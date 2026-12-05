// Procedural Sci-Fi Web Audio API sound engine + Genuine Tunisian Darja Story Voice (Gemini TTS + SpeechSynthesis fallback)

const clientWavCache = new Map<string, Promise<ArrayBuffer | null>>();

export interface VoiceMetrics {
  level: number;
  bass: number;
  treble: number;
  speaking: boolean;
  elapsedMs: number;
  beatIndex: number;
  wordIndex: number;
  totalWords: number;
  wordPulse: number;
  storyProgress: number;
}

export interface WordSpan {
  beatIndex: number;
  wordIndex: number;
  startNorm: number;
  endNorm: number;
  text: string;
}

function getPhoneticTokenWeight(token: string): number {
  if (/\d/.test(token)) {
    // Arabic spoken numbers (e.g. 1.65 or 82) carry many syllables
    return Math.max(8, token.length * 4.2);
  }
  const cleanLen = token.replace(/[.,،؛:!؟…]/g, '').length;
  const pauseBonus = /[.,،؛:!؟…]/.test(token) ? 2.5 : 0;
  return Math.max(2.5, cleanLen) + pauseBonus;
}

export function buildWordTimeline(beats: string[]): {
  spans: WordSpan[];
  totalWords: number;
} {
  const spans: WordSpan[] = [];
  const rawTokens: Array<{ beatIndex: number; weight: number; text: string }> = [];
  let totalWeight = 0;

  beats.forEach((beat, bIdx) => {
    const words = beat
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    words.forEach((w) => {
      const weight = getPhoneticTokenWeight(w);
      rawTokens.push({ beatIndex: bIdx, weight, text: w });
      totalWeight += weight;
    });
    if (bIdx < beats.length - 1) {
      totalWeight += 1.5; // minimal natural breath between continuous sentences
    }
  });

  if (rawTokens.length === 0 || totalWeight <= 0) {
    return { spans: [], totalWords: 0 };
  }

  let cursor = 0;
  let lastBeat = 0;
  rawTokens.forEach((tok, wIdx) => {
    if (tok.beatIndex !== lastBeat) {
      cursor += 1.5 / totalWeight;
      lastBeat = tok.beatIndex;
    }
    const width = tok.weight / totalWeight;
    spans.push({
      beatIndex: tok.beatIndex,
      wordIndex: wIdx,
      startNorm: cursor,
      endNorm: cursor + width,
      text: tok.text,
    });
    cursor += width;
  });

  return { spans, totalWords: spans.length };
}

export function findWordIndexInBeat(
  beats: string[],
  beatIndex: number,
  searchToken: string,
  occurrence = 0
): number {
  const { spans } = buildWordTimeline(beats);
  const beatSpans = spans.filter((s) => s.beatIndex === beatIndex);
  if (beatSpans.length === 0) return 0;

  const normalizedSearch = searchToken.trim().toLowerCase();
  if (!normalizedSearch) return beatSpans[0].wordIndex;

  let seen = 0;
  for (const s of beatSpans) {
    if (s.text.toLowerCase().includes(normalizedSearch)) {
      if (seen === occurrence) return s.wordIndex;
      seen++;
    }
  }

  // Fallback: multi-word substring search inside beat text
  const beatText = (beats[beatIndex] ?? '').toLowerCase();
  const charPos = beatText.indexOf(normalizedSearch);
  if (charPos >= 0) {
    const wordsBefore = beatText
      .slice(0, charPos)
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    const clampedIdx = Math.min(beatSpans.length - 1, wordsBefore);
    return beatSpans[clampedIdx].wordIndex;
  }

  return beatSpans[Math.floor(beatSpans.length * 0.45)].wordIndex;
}

class CosmicSoundEngine {
  private ctx: AudioContext | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private voiceAnalyser: AnalyserNode | null = null;
  private voiceFreqData: Uint8Array<ArrayBuffer> | null = null;
  private voiceStartMs = 0;
  private voiceDurationMs = 0;
  private wordTimeline: WordSpan[] = [];
  private totalStoryWords = 0;
  private activeBeatIndex = 0;
  private activeWordIndex = 0;
  private lastWordTriggerAt = 0;
  private prevLevel = 0;
  private fallbackSpeaking = false;
  private muted = false;
  private shuffleTimerId: number | null = null;
  private shuffleWindSrc: AudioBufferSourceNode | null = null;
  private shuffleWindGain: GainNode | null = null;

  public unlock(): AudioContext | null {
    return this.ensureContext();
  }

  public ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopVoice();
      this.stopDeckShuffleLoop();
      this.stopAmbientDrone();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isVoiceActive(): boolean {
    if (this.muted) return false;
    if (this.activeVoiceSource || this.fallbackSpeaking) return true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      return window.speechSynthesis.speaking || window.speechSynthesis.pending;
    }
    return false;
  }

  public setFallbackSpeaking(
    speaking: boolean,
    beatIndex?: number,
    totalBeats?: number
  ): void {
    this.fallbackSpeaking = speaking;
    if (typeof beatIndex === 'number') {
      this.activeBeatIndex = beatIndex;
    }
    if (speaking && this.voiceStartMs === 0) {
      this.voiceStartMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    } else if (!speaking && !this.activeVoiceSource) {
      this.voiceStartMs = 0;
      if (typeof totalBeats === 'number' && typeof beatIndex === 'number' && beatIndex >= totalBeats - 1) {
        this.activeWordIndex = Math.max(0, this.totalStoryWords - 1);
      }
    }
  }

  public configureStoryTimeline(beats: string[], estimatedTotalMs?: number): void {
    const built = buildWordTimeline(beats);
    this.wordTimeline = built.spans;
    this.totalStoryWords = built.totalWords;
    if (typeof estimatedTotalMs === 'number' && estimatedTotalMs > 0) {
      this.voiceDurationMs = estimatedTotalMs;
    }
    this.activeBeatIndex = 0;
    this.activeWordIndex = 0;
    this.lastWordTriggerAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  }

  public triggerWordBoundary(beatIndex: number, globalWordIndex: number): void {
    this.activeBeatIndex = beatIndex;
    this.activeWordIndex = globalWordIndex;
    this.lastWordTriggerAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  }

  public getVoiceMetrics(nowMs: number): VoiceMetrics {
    if (this.muted) {
      return {
        level: 0,
        bass: 0,
        treble: 0,
        speaking: false,
        elapsedMs: 0,
        beatIndex: 0,
        wordIndex: 0,
        totalWords: this.totalStoryWords,
        wordPulse: 0,
        storyProgress: 0,
      };
    }

    const elapsedMs = this.voiceStartMs > 0 ? Math.max(0, nowMs - this.voiceStartMs) : 0;

    if (this.activeVoiceSource && this.voiceAnalyser && this.voiceFreqData) {
      this.voiceAnalyser.getByteFrequencyData(this.voiceFreqData);
      const data = this.voiceFreqData;
      const len = data.length;
      let sum = 0;
      let bassSum = 0;
      let trebleSum = 0;
      const bassEnd = Math.min(8, len);
      const trebleStart = Math.min(10, len);
      const trebleEnd = Math.min(28, len);

      for (let i = 0; i < len; i++) {
        const v = data[i];
        sum += v;
        if (i < bassEnd) bassSum += v;
        if (i >= trebleStart && i < trebleEnd) trebleSum += v;
      }

      const rawLevel = Math.min(1, (sum / (Math.max(1, len) * 255)) * 2.45);
      const bass = Math.min(1, (bassSum / (Math.max(1, bassEnd) * 255)) * 2.0);
      const treble = Math.min(
        1,
        (trebleSum / (Math.max(1, trebleEnd - trebleStart) * 255)) * 2.5
      );
      const speaking = rawLevel > 0.032;

      const storyProgress =
        this.voiceDurationMs > 0 ? Math.min(1, elapsedMs / this.voiceDurationMs) : 0;

      // Advance word & beat along exact timeline + trigger pulse on word transition or rising vocal syllable
      let resolvedBeat = this.activeBeatIndex;
      let resolvedWord = this.activeWordIndex;
      if (this.wordTimeline.length > 0) {
        const found =
          this.wordTimeline.find((s) => storyProgress <= s.endNorm) ??
          this.wordTimeline[this.wordTimeline.length - 1];
        if (found) {
          resolvedBeat = found.beatIndex;
          resolvedWord = found.wordIndex;
        }
      }

      const syllableRising =
        rawLevel - this.prevLevel > 0.065 &&
        rawLevel > 0.14 &&
        nowMs - this.lastWordTriggerAt > 140;
      if (resolvedWord !== this.activeWordIndex || syllableRising) {
        this.activeWordIndex = resolvedWord;
        this.activeBeatIndex = resolvedBeat;
        this.lastWordTriggerAt = nowMs;
      }
      this.prevLevel = rawLevel;

      const sinceWord = Math.max(0, nowMs - this.lastWordTriggerAt);
      const wordPulse = speaking ? Math.exp(-sinceWord / 170) : 0;

      return {
        level: rawLevel,
        bass,
        treble,
        speaking,
        elapsedMs,
        beatIndex: resolvedBeat,
        wordIndex: resolvedWord,
        totalWords: this.totalStoryWords,
        wordPulse,
        storyProgress,
      };
    }

    if (this.fallbackSpeaking) {
      const syllable =
        0.5 +
        0.28 * Math.sin(nowMs * 0.014) +
        0.18 * Math.sin(nowMs * 0.031 + 1.1) +
        0.12 * Math.cos(nowMs * 0.007);
      const pauseGate = Math.sin(nowMs * 0.0024) > -0.78 ? 1 : 0.12;
      const level = Math.max(0.08, Math.min(0.95, syllable * pauseGate));
      const bass = Math.min(1, level * (0.82 + 0.18 * Math.sin(nowMs * 0.019)));
      const treble = Math.min(1, level * (0.7 + 0.3 * Math.cos(nowMs * 0.027)));
      const speaking = pauseGate > 0.2;

      const storyProgress =
        this.voiceDurationMs > 0
          ? Math.min(1, elapsedMs / this.voiceDurationMs)
          : Math.min(1, elapsedMs / 24000);

      if (this.wordTimeline.length > 0 && nowMs - this.lastWordTriggerAt > 260 && speaking) {
        const expected =
          this.wordTimeline.find((s) => storyProgress <= s.endNorm) ??
          this.wordTimeline[this.wordTimeline.length - 1];
        if (expected && expected.beatIndex === this.activeBeatIndex && expected.wordIndex > this.activeWordIndex) {
          this.activeWordIndex = expected.wordIndex;
          this.lastWordTriggerAt = nowMs;
        }
      }

      const sinceWord = Math.max(0, nowMs - this.lastWordTriggerAt);
      const wordPulse = speaking ? Math.exp(-sinceWord / 185) : 0;

      return {
        level,
        bass,
        treble,
        speaking,
        elapsedMs,
        beatIndex: this.activeBeatIndex,
        wordIndex: this.activeWordIndex,
        totalWords: this.totalStoryWords,
        wordPulse,
        storyProgress,
      };
    }

    return {
      level: 0,
      bass: 0,
      treble: 0,
      speaking: false,
      elapsedMs: 0,
      beatIndex: this.activeBeatIndex,
      wordIndex: this.activeWordIndex,
      totalWords: this.totalStoryWords,
      wordPulse: 0,
      storyProgress: 0,
    };
  }

  public stopVoice(): void {
    this.fallbackSpeaking = false;
    this.voiceStartMs = 0;
    this.voiceDurationMs = 0;
    this.prevLevel = 0;
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.onended = null;
        this.activeVoiceSource.stop();
        this.activeVoiceSource.disconnect();
      } catch {
        // ignore
      }
      this.activeVoiceSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public async playWavBuffer(
    wavBytes: ArrayBuffer,
    beats: string[],
    onEnded: () => void
  ): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return false;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (ctx.state !== 'running') {
        return false;
      }
      // Clone slice because decodeAudioData detaches the passed ArrayBuffer
      const decoded = await ctx.decodeAudioData(wavBytes.slice(0));
      if (this.muted) return false;

      this.stopVoice();
      this.configureStoryTimeline(beats);
      this.voiceDurationMs = Math.max(1500, decoded.duration * 1000);

      const source = ctx.createBufferSource();
      source.buffer = decoded;

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = 1.25;

      if (!this.voiceAnalyser) {
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.7;
        this.voiceAnalyser = analyser;
        const buf = new ArrayBuffer(analyser.frequencyBinCount);
        this.voiceFreqData = new Uint8Array(buf);
      }

      source.connect(voiceGain);
      voiceGain.connect(this.voiceAnalyser);
      this.voiceAnalyser.connect(ctx.destination);

      this.activeVoiceSource = source;
      this.voiceStartMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      source.onended = () => {
        if (this.activeVoiceSource === source) {
          this.activeVoiceSource = null;
          this.voiceStartMs = 0;
          this.voiceDurationMs = 0;
        }
        onEnded();
      };

      source.start(0);
      return true;
    } catch {
      return false;
    }
  }

  public playPortalExpansion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'sawtooth';
    bassOsc.frequency.setValueAtTime(110, now);
    bassOsc.frequency.exponentialRampToValueAtTime(34, now + 2.6);

    const bassFilter = ctx.createBiquadFilter();
    bassFilter.type = 'lowpass';
    bassFilter.frequency.setValueAtTime(240, now);
    bassFilter.frequency.exponentialRampToValueAtTime(90, now + 2.6);

    bassGain.gain.setValueAtTime(0.001, now);
    bassGain.gain.linearRampToValueAtTime(0.14, now + 0.5);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 3.0);

    bassOsc.connect(bassFilter);
    bassFilter.connect(bassGain);
    bassGain.connect(ctx.destination);
    bassOsc.start(now);
    bassOsc.stop(now + 3.05);

    [392, 523.25, 783.99, 1046.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.linearRampToValueAtTime(0.035, now + idx * 0.14 + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + 2.95);
    });
  }

  public playBlackHoleGateOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const bufferSize = ctx.sampleRate * 1.3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.9);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 1.3);

    [261.63, 392.0, 523.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      g.gain.setValueAtTime(0.001, now + i * 0.06);
      g.gain.linearRampToValueAtTime(0.035, now + i * 0.06 + 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + 1.55);
    });
  }

  public playCardReveal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [587.33, 880.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(0.03, now + i * 0.07 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + 0.6);
    });
  }

  public playCardWindDescend(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 0.9);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(640, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.85);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.88);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.9);
  }

  public playCardSkyDissolve(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + i * 0.07 + 0.7);
      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(0.025, now + i * 0.07 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + i * 0.07 + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.85);
    });
  }

  public playVerdictChime(isStrong: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = isStrong
      ? [523.25, 659.25, 783.99, 1046.5]
      : [311.13, 369.99, 466.16, 392.0];

    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isStrong ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.11);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.linearRampToValueAtTime(0.04, now + idx * 0.11 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + 1.45);
    });
  }

  public playPortalClosing(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Gentle inward cosmic contraction chord + reverse whoosh
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(92, now);
    bassOsc.frequency.exponentialRampToValueAtTime(28, now + 1.9);

    bassGain.gain.setValueAtTime(0.001, now);
    bassGain.gain.linearRampToValueAtTime(0.11, now + 0.25);
    bassGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.0);

    bassOsc.connect(bassGain);
    bassGain.connect(ctx.destination);
    bassOsc.start(now);
    bassOsc.stop(now + 2.05);

    [659.25, 493.88, 329.63, 220.0].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.linearRampToValueAtTime(0.032, now + idx * 0.14 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + 1.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + 1.9);
    });
  }

  public startAmbientDrone(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.droneOsc1) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 160;

    // Keep drone subtle so Tunisian story narration is crystal clear
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.02, now + 1.2);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 55;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 82.41;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);

    this.droneOsc1 = osc1;
    this.droneOsc2 = osc2;
    this.droneGain = gain;
  }

  public playPortalIntroIgnition(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Immediate fiery wind-ignition noise swell (0s -> 1.8s)
    const len = Math.floor(ctx.sampleRate * 1.9);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.7);
    filter.frequency.exponentialRampToValueAtTime(420, now + 1.8);
    filter.Q.value = 1.4;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.14, now + 0.18);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 1.9);

    // Rich cosmic opening chord
    [130.81, 196.0, 261.63, 392.0, 523.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx < 2 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(idx < 2 ? 420 : 2200, now);
      g.gain.setValueAtTime(0.001, now + idx * 0.08);
      g.gain.linearRampToValueAtTime(idx < 2 ? 0.055 : 0.04, now + idx * 0.08 + 0.16);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 2.3);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + 2.35);
    });
  }

  public playCardsEmergeChoir(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const chimeNotes = [329.63, 392.0, 493.88, 587.33, 659.25, 783.99, 987.77, 1174.66];
    chimeNotes.forEach((freq, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.032, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0006, t + 1.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  }

  public startDeckShuffleLoop(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    this.stopDeckShuffleLoop();

    const now = ctx.currentTime;
    // Continuous cosmic air swirl across 5s shuffle
    const len = Math.floor(ctx.sampleRate * 5.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const mod = 0.55 + 0.45 * Math.sin((i / ctx.sampleRate) * Math.PI * 5.2);
      data[i] = (Math.random() * 2 - 1) * mod;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(360, now);
    bp.frequency.linearRampToValueAtTime(920, now + 2.4);
    bp.frequency.linearRampToValueAtTime(480, now + 5.0);
    bp.Q.value = 1.3;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.45);
    gain.gain.setValueAtTime(0.085, now + 4.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 5.1);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 5.15);

    this.shuffleWindSrc = src;
    this.shuffleWindGain = gain;

    // Rapid soft tarot-card flutter ticks during 5s space shuffle
    const flutter = () => {
      const c = this.ensureContext();
      if (!c || this.muted) return;
      const t = c.currentTime;
      const tickBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.055), c.sampleRate);
      const ch = tickBuf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ch.length * 0.35));
      }
      const s = c.createBufferSource();
      s.buffer = tickBuf;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1100 + Math.random() * 900;
      f.Q.value = 1.8;
      const g = c.createGain();
      g.gain.value = 0.048;
      s.connect(f);
      f.connect(g);
      g.connect(c.destination);
      s.start(t);
      s.stop(t + 0.06);
    };

    if (typeof window !== 'undefined') {
      flutter();
      this.shuffleTimerId = window.setInterval(flutter, 145);
    }
  }

  public stopDeckShuffleLoop(): void {
    if (this.shuffleTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.shuffleTimerId);
      this.shuffleTimerId = null;
    }
    if (this.shuffleWindSrc) {
      try {
        this.shuffleWindSrc.stop();
        this.shuffleWindSrc.disconnect();
      } catch {
        // ignore
      }
      this.shuffleWindSrc = null;
    }
    if (this.shuffleWindGain) {
      try {
        this.shuffleWindGain.disconnect();
      } catch {
        // ignore
      }
      this.shuffleWindGain = null;
    }
  }

  public playCardDrawWind(slotIndex: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Crisp air whoosh as card rockets from the swirling deck
    const len = Math.floor(ctx.sampleRate * 0.85);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.78);
    filter.Q.value = 1.5;

    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.001, now);
    wGain.gain.linearRampToValueAtTime(0.095, now + 0.14);
    wGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.82);

    src.connect(filter);
    filter.connect(wGain);
    wGain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.84);

    // Ascending 7-step harmonic chime as the card locks into its side-by-side slot
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99];
    const tone = scale[slotIndex % scale.length];
    const osc = ctx.createOscillator();
    const tGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(tone, now + 0.22);
    tGain.gain.setValueAtTime(0.001, now + 0.22);
    tGain.gain.linearRampToValueAtTime(0.045, now + 0.28);
    tGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.95);
    osc.connect(tGain);
    tGain.connect(ctx.destination);
    osc.start(now + 0.22);
    osc.stop(now + 1.0);
  }

  public playRemainingCardsVanish(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 1.15);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(550, now);
    hp.frequency.exponentialRampToValueAtTime(3400, now + 1.05);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 1.12);

    src.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 1.14);

    [880, 1046.5, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + i * 0.08 + 0.65);
      oGain.gain.setValueAtTime(0.001, now + i * 0.08);
      oGain.gain.linearRampToValueAtTime(0.025, now + i * 0.08 + 0.05);
      oGain.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.08 + 0.72);
      osc.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.75);
    });
  }

  public stopAmbientDrone(): void {
    if (this.droneOsc1) {
      try {
        this.droneOsc1.stop();
        this.droneOsc1.disconnect();
      } catch {
        // ignore
      }
      this.droneOsc1 = null;
    }
    if (this.droneOsc2) {
      try {
        this.droneOsc2.stop();
        this.droneOsc2.disconnect();
      } catch {
        // ignore
      }
      this.droneOsc2 = null;
    }
    if (this.droneGain) {
      this.droneGain.disconnect();
      this.droneGain = null;
    }
  }
}

export const cosmicAudio = new CosmicSoundEngine();

let ttsQuotaCooldownUntil = 0;

export function prefetchTunisianSpeech(
  beats: string[],
  bypassCooldown = false
): Promise<ArrayBuffer | null> {
  const storyText = beats.join('، ');
  if (!storyText) return Promise.resolve(null);

  const existing = clientWavCache.get(storyText);
  if (existing) return existing;

  if (!bypassCooldown && Date.now() < ttsQuotaCooldownUntil) {
    return Promise.resolve(null);
  }

  const task = fetch('/api/tts-tunisian', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: storyText }),
  })
    .then(async (res) => {
      if (res.status === 429 || res.status === 503) {
        const retryHeader = Number(res.headers.get('Retry-After'));
        const cooldownMs =
          Number.isFinite(retryHeader) && retryHeader > 0
            ? Math.min(retryHeader * 1000, 90_000)
            : 45_000;
        ttsQuotaCooldownUntil = Date.now() + cooldownMs;
        clientWavCache.delete(storyText);
        return null;
      }
      if (!res.ok) {
        clientWavCache.delete(storyText);
        return null;
      }
      const buf = await res.arrayBuffer();
      return buf.byteLength > 100 ? buf : null;
    })
    .catch(() => {
      clientWavCache.delete(storyText);
      return null;
    });

  if (clientWavCache.size >= 48) {
    const firstKey = clientWavCache.keys().next().value;
    if (firstKey) clientWavCache.delete(firstKey);
  }
  clientWavCache.set(storyText, task);
  return task;
}

function getVoicesReady(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }
  const initial = window.speechSynthesis.getVoices();
  if (initial.length > 0) return Promise.resolve(initial);

  return new Promise((resolve) => {
    let resolved = false;
    const finish = () => {
      if (resolved) return;
      resolved = true;
      window.speechSynthesis.removeEventListener('voiceschanged', finish);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener('voiceschanged', finish);
    window.setTimeout(finish, 450);
  });
}

function findStrictArabicVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const arabicOnly = voices.filter(
    (v) =>
      v.lang.toLowerCase().startsWith('ar') &&
      !/french|français|francais|english|anglais/i.test(v.name)
  );
  if (arabicOnly.length === 0) return null;
  return (
    arabicOnly.find((v) => v.lang.toLowerCase().startsWith('ar-tn')) ||
    arabicOnly.find((v) => v.lang.toLowerCase().startsWith('ar-dz')) ||
    arabicOnly.find((v) => v.lang.toLowerCase().startsWith('ar-ma')) ||
    arabicOnly.find((v) => v.lang.toLowerCase().startsWith('ar-eg')) ||
    arabicOnly[0]
  );
}

function playFallbackSpeechSynthesis(
  beats: string[],
  isCancelled: () => boolean,
  onComplete: () => void
): () => void {
  const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
  let timerId = 0;
  let watchdogId = 0;
  let keepAliveId = 0;

  const totalEstimatedMs = beats.reduce(
    (sum, b) => sum + Math.max(2600, b.length * 105),
    0
  );
  cosmicAudio.configureStoryTimeline(beats, totalEstimatedMs);
  const beatWordOffsets: number[] = [];
  let runningWords = 0;
  for (const b of beats) {
    beatWordOffsets.push(runningWords);
    runningWords += b.trim().split(/\s+/).filter(Boolean).length;
  }

  const playBeat = async (beatIndex: number) => {
    if (isCancelled()) return;
    if (beatIndex >= beats.length) {
      window.clearInterval(keepAliveId);
      cosmicAudio.setFallbackSpeaking(false, beatIndex, beats.length);
      onComplete();
      return;
    }

    const beatText = beats[beatIndex];
    const beatOffset = beatWordOffsets[beatIndex] ?? 0;
    const beatWords = beatText.trim().split(/\s+/).filter(Boolean);
    let finished = false;
    const finishBeat = () => {
      if (isCancelled() || finished) return;
      finished = true;
      window.clearInterval(keepAliveId);
      window.clearTimeout(watchdogId);
      cosmicAudio.setFallbackSpeaking(false, beatIndex, beats.length);
      timerId = window.setTimeout(() => {
        void playBeat(beatIndex + 1);
      }, 20);
    };

    const estimatedMs = Math.max(2600, beatText.length * 105);
    cosmicAudio.setFallbackSpeaking(true, beatIndex, beats.length);
    cosmicAudio.triggerWordBoundary(beatIndex, beatOffset);

    if (hasSpeech) {
      try {
        const voices = await getVoicesReady();
        if (isCancelled()) return;

        // CRITICAL: Never fall back to window.speechSynthesis without an explicit ar-* voice,
        // otherwise browsers with a French system locale speak in French!
        const voice = findStrictArabicVoice(voices);
        if (voice) {
          const utterance = new SpeechSynthesisUtterance(beatText);
          utterance.voice = voice;
          utterance.lang = voice.lang;
          utterance.rate = 1.0;
          utterance.pitch = 0.96;
          utterance.volume = 1.0;

          let localWordCursor = 0;
          utterance.onboundary = (ev) => {
            if (ev.name === 'word') {
              const charIdx = ev.charIndex ?? 0;
              const prefixWords = beatText
                .slice(0, Math.max(0, charIdx + 1))
                .trim()
                .split(/\s+/)
                .filter(Boolean).length;
              localWordCursor = Math.min(
                Math.max(0, beatWords.length - 1),
                Math.max(localWordCursor, prefixWords - 1)
              );
              cosmicAudio.triggerWordBoundary(beatIndex, beatOffset + localWordCursor);
            }
          };

          // Prevent Chromium pause bug on Arabic utterances longer than ~14s
          window.clearInterval(keepAliveId);
          keepAliveId = window.setInterval(() => {
            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          }, 6000);

          const startedAt = performance.now();
          const handleUtteranceEnd = () => {
            const elapsed = performance.now() - startedAt;
            if (elapsed < 450) {
              window.clearTimeout(watchdogId);
              watchdogId = window.setTimeout(finishBeat, Math.max(2200, estimatedMs - elapsed));
              return;
            }
            finishBeat();
          };

          utterance.onend = handleUtteranceEnd;
          utterance.onerror = handleUtteranceEnd;
          window.speechSynthesis.speak(utterance);
          // Generous hang guard only if speechSynthesis engine stalls silently
          watchdogId = window.setTimeout(finishBeat, Math.max(14000, beatText.length * 195 + 6500));
          return;
        }
      } catch {
        // ignore and run visual cadence timing
      }
    }

    watchdogId = window.setTimeout(finishBeat, estimatedMs);
  };

  void playBeat(0);

  return () => {
    cosmicAudio.setFallbackSpeaking(false);
    window.clearTimeout(timerId);
    window.clearTimeout(watchdogId);
    window.clearInterval(keepAliveId);
    if (hasSpeech) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  };
}

export function playTunisianStoryNarration(
  beats: string[],
  muted: boolean,
  onComplete?: () => void
): () => void {
  if (typeof window === 'undefined' || muted || beats.length === 0) {
    return () => {};
  }

  let cancelled = false;
  let cleanupFallback: (() => void) | null = null;
  let startTimer = 0;

  const finishAll = () => {
    if (!cancelled) {
      onComplete?.();
    }
  };

  startTimer = window.setTimeout(async () => {
    if (cancelled) return;
    // Always check server cache/synthesis for active card narration
    const wavBytes = await prefetchTunisianSpeech(beats, true);
    if (cancelled) return;

    if (wavBytes) {
      const played = await cosmicAudio.playWavBuffer(wavBytes, beats, finishAll);
      if (played) return;
    }

    if (!cancelled) {
      cleanupFallback = playFallbackSpeechSynthesis(
        beats,
        () => cancelled,
        finishAll
      );
    }
  }, 20);

  return () => {
    cancelled = true;
    window.clearTimeout(startTimer);
    cleanupFallback?.();
    cosmicAudio.stopVoice();
  };
}
