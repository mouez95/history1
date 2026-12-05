import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Modality, type LiveServerMessage } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Dedicated v1beta Gemini TTS client (required for speechMetadata & speechConfig)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Standard Gemini client for Search Grounding (club budgets, issues, absences)
const textAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const TTS_CACHE_DIR = path.join(__dirname, '.tts-cache');
const ttsAudioCache = new Map<string, Buffer>();
const ttsModelCooldownUntil = new Map<string, number>();
const TTS_MODELS_PRIORITY = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'] as const;

function getTtsDiskCachePath(text: string): string {
  const hash = crypto.createHash('sha256').update(`v3:${text}`).digest('hex');
  return path.join(TTS_CACHE_DIR, `${hash}.wav`);
}

function readTtsDiskCache(text: string): Buffer | null {
  try {
    const filePath = getTtsDiskCachePath(text);
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      if (buf.byteLength > 100) return buf;
    }
  } catch {
    // ignore disk cache read errors
  }
  return null;
}

function writeTtsDiskCache(text: string, wavBuffer: Buffer): void {
  try {
    fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
    fs.writeFileSync(getTtsDiskCachePath(text), wavBuffer);
  } catch {
    // ignore disk cache write errors
  }
}

function sanitizeServerTunisianText(input: string): string {
  return input
    .replace(/(\d+)\.(\d+)/g, '$1 فاصل $2')
    .replace(/%/g, ' بالمية')
    .replace(/[A-Za-zÀ-ÖØ-öø-ÿ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pcm16ToWavBuffer(pcmBuffer: Buffer, sampleRate = 24000, numChannels = 1): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * numChannels * 2;
  const blockAlign = numChannels * 2;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.byteLength, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM subchunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34); // bits per sample
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.byteLength, 40);
  return Buffer.concat([header, pcmBuffer]);
}

async function synthesizeViaGeminiLive(text: string): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const pcmChunks: Buffer[] = [];
    let settled = false;
    let sessionRef: Awaited<ReturnType<typeof ttsAi.live.connect>> | null = null;

    const cleanup = () => {
      if (sessionRef) {
        try {
          sessionRef.close();
        } catch {
          // ignore
        }
        sessionRef = null;
      }
    };

    const finishSuccess = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      cleanup();
      if (pcmChunks.length === 0) {
        reject(new Error('Gemini Live returned empty audio'));
        return;
      }
      resolve(pcm16ToWavBuffer(Buffer.concat(pcmChunks), 24000, 1));
    };

    const finishError = (err: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      cleanup();
      reject(err);
    };

    const timeoutId = setTimeout(() => {
      if (pcmChunks.length > 0) {
        finishSuccess();
      } else {
        finishError(new Error('Gemini Live TTS timeout'));
      }
    }, 15000);

    ttsAi.live
      .connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } },
          },
          systemInstruction:
            'You are a Tunisian colloquial Arabic football analyst narrator. Read the user text aloud word-for-word ONLY in authentic Tunisian colloquial Arabic (الدارجة الشعبية التونسية) with continuous, fluid, energetic pacing and zero long pauses. Never speak French or English, and never add extra commentary.',
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            for (const part of message.serverContent?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                pcmChunks.push(Buffer.from(part.inlineData.data, 'base64'));
              }
            }
            if (message.serverContent?.turnComplete) {
              finishSuccess();
            }
          },
          onerror: (err: unknown) => {
            finishError(err);
          },
        },
      })
      .then((session) => {
        if (settled) {
          try {
            session.close();
          } catch {
            // ignore
          }
          return;
        }
        sessionRef = session;
        session.sendClientContent({
          turns: [
            {
              role: 'user',
              parts: [
                {
                  text: `اقرأ هذا النص بالتونسية الدارجة فقط بدون أي كلمة فرنسية:\n${text}`,
                },
              ],
            },
          ],
          turnComplete: true,
        });
      })
      .catch(finishError);
  });
}

function isQuotaOrRateError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return String(err).includes('429') || String(err).includes('RESOURCE_EXHAUSTED');
  }
  const e = err as { status?: number; code?: number; message?: string };
  if (e.status === 429 || e.code === 429) return true;
  const msg = String(e.message ?? err);
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');
}

function parseRetryAfterMs(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const secMatch = msg.match(/retryDelay["']?\s*[:=]\s*["']?(\d+)s/i);
  if (secMatch) {
    const secs = parseInt(secMatch[1], 10);
    if (Number.isFinite(secs) && secs > 0) {
      return Math.min(secs * 1000, 60 * 60 * 1000);
    }
  }
  return 10 * 60 * 1000;
}

interface EspnStat {
  name: string;
  value?: number;
}

interface EspnStandingEntry {
  team: {
    id: string;
    displayName: string;
    shortDisplayName?: string;
    abbreviation?: string;
    logos?: Array<{ href: string }>;
  };
  stats: EspnStat[];
}

interface EspnStandingGroup {
  name?: string;
  abbreviation?: string;
  standings?: {
    entries?: EspnStandingEntry[];
  };
}

interface TeamStanding {
  id: string;
  rank: number;
  name: string;
  shortName: string;
  logo: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
}

interface StandingsGroup {
  slug?: string;
  groupName: string;
  entries: TeamStanding[];
}

interface CompetitionPayload {
  slug: string;
  leagueName: string;
  leagueLogo: string;
  seasonDisplay: string;
  todayDate: string;
  matches: Array<Record<string, unknown>>;
  standingsGroups: StandingsGroup[];
  updatedAt: string;
}

const competitionCache = new Map<string, { expiresAt: number; payload: CompetitionPayload }>();
let globalMatchesCache: { expiresAt: number; payload: CompetitionPayload } | null = null;
let globalMatchesInFlight: Promise<CompetitionPayload> | null = null;

interface MatchContextIntel {
  fixtureId: string;
  homeBudgetAr: string;
  awayBudgetAr: string;
  homeBudgetDisplay: string;
  awayBudgetDisplay: string;
  homeIssuesAr: string;
  awayIssuesAr: string;
  homeInjuries: string[];
  awayInjuries: string[];
  sourceType: 'espn_and_search' | 'search' | 'espn' | 'standings_derived';
  verifiedSources?: Array<{ title: string; uri: string }>;
}

const matchContextCache = new Map<string, { expiresAt: number; payload: MatchContextIntel }>();
const matchContextInFlight = new Map<string, Promise<MatchContextIntel>>();
let matchContextSearchCooldownUntil = 0;

interface MatchContextQuery {
  fixtureId: string;
  slug: string;
  home: string;
  away: string;
  league: string;
  homeRank?: number;
  awayRank?: number;
  homePlayed?: number;
  awayPlayed?: number;
  homeGf?: number;
  homeGa?: number;
  awayGf?: number;
  awayGa?: number;
}

function normalizeMatchToken(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

async function fetchEspnSummaryInjuries(
  slug: string,
  fixtureId: string,
  homeTeam: string,
  awayTeam: string
): Promise<{ homeInjuries: string[]; awayInjuries: string[] }> {
  const result: { homeInjuries: string[]; awayInjuries: string[] } = {
    homeInjuries: [],
    awayInjuries: [],
  };
  if (!slug || slug === 'all' || slug in LIVESCORE_STAGE_MAP || !/^\d+$/.test(fixtureId)) {
    return result;
  }

  try {
    const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(
      slug
    )}/summary?event=${encodeURIComponent(fixtureId)}`;
    const resp = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (!resp.ok) return result;
    const json = (await resp.json()) as {
      injuries?: Array<{
        team?: { displayName?: string; shortDisplayName?: string };
        injuries?: Array<{
          status?: string;
          athlete?: { displayName?: string; shortName?: string };
          type?: { description?: string; abbreviation?: string };
          details?: { type?: string; detail?: string };
        }>;
      }>;
    };

    const normHome = normalizeMatchToken(homeTeam);
    const normAway = normalizeMatchToken(awayTeam);

    for (const teamGroup of json.injuries ?? []) {
      const teamName = normalizeMatchToken(
        teamGroup.team?.displayName || teamGroup.team?.shortDisplayName || ''
      );
      if (!teamName) continue;

      const isHome =
        teamName === normHome ||
        teamName.includes(normHome) ||
        normHome.includes(teamName);
      const isAway =
        !isHome &&
        (teamName === normAway ||
          teamName.includes(normAway) ||
          normAway.includes(teamName));
      if (!isHome && !isAway) continue;

      const parsed = (teamGroup.injuries ?? [])
        .map((entry) => {
          const player = entry.athlete?.displayName || entry.athlete?.shortName || '';
          if (!player) return '';
          const reason =
            entry.details?.type || entry.type?.description || entry.status || '';
          return reason ? `${player} (${reason})` : player;
        })
        .filter(Boolean)
        .slice(0, 3);

      if (isHome) {
        result.homeInjuries.push(...parsed);
      } else if (isAway) {
        result.awayInjuries.push(...parsed);
      }
    }
  } catch {
    // Ignore ESPN summary fetch timeout/errors and continue cleanly
  }
  return result;
}

function buildHonestStandingsIssueAr(
  played: number | undefined,
  gf: number | undefined,
  ga: number | undefined,
  rank: number | undefined
): string {
  if (!played || played <= 0 || gf === undefined || ga === undefined) {
    return 'ضغط التنافس في جدول البطولة وتقلّب إيقاع النتائج';
  }
  const avgGa = ga / played;
  const avgGf = gf / played;
  if (avgGa >= 1.45) {
    return `هشاشة دفاعية واضحة بمعدل استقبال ${avgGa.toFixed(2)} هدف في اللقاء`;
  }
  if (avgGf <= 0.95) {
    return `نقص الفاعلية الهجومية بمعدل تسجيل ${avgGf.toFixed(2)} هدف في اللقاء`;
  }
  if (rank && rank >= 12) {
    return `ضغط النزول وحساسية المركز ${rank} في الترتيب العام`;
  }
  return `تحدّي الثبات البدني وتوزيع المجهود في صراع النقاط`;
}

function extractJsonBlock(raw: string): Record<string, unknown> | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace < 0 || lastBrace <= firstBrace) return null;
  try {
    const parsed = JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function fetchMatchContextIntel(q: MatchContextQuery): Promise<MatchContextIntel> {
  const cacheKey = `${q.fixtureId}:${normalizeMatchToken(q.home)}:${normalizeMatchToken(q.away)}`;
  const cached = matchContextCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const inflight = matchContextInFlight.get(cacheKey);
  if (inflight) return inflight;

  const task = (async (): Promise<MatchContextIntel> => {
    const espnResult = await fetchEspnSummaryInjuries(q.slug, q.fixtureId, q.home, q.away);
    const hasEspnInjuries =
      espnResult.homeInjuries.length > 0 || espnResult.awayInjuries.length > 0;

    let searchParsed: Record<string, unknown> | null = null;
    const verifiedSources: Array<{ title: string; uri: string }> = [];

    if (process.env.GEMINI_API_KEY && Date.now() >= matchContextSearchCooldownUntil) {
      try {
        const prompt = `Search for verified real-world football club facts for the match "${q.home}" vs "${q.away}" (${q.league || 'football'}).
Return ONLY a JSON object with these exact keys (in Arabic, strictly verified facts—never invent injured players or budgets; leave empty string "" or empty array [] if unavailable or uncertain):
{
  "homeBudgetDisplay": "short squad market value or annual budget in Arabic e.g. 920 مليون € or empty string if unknown",
  "awayBudgetDisplay": "short squad market value or annual budget in Arabic or empty string if unknown",
  "homeBudgetAr": "concise Arabic sentence explaining home club approximate squad value/budget (or empty string)",
  "awayBudgetAr": "concise Arabic sentence explaining away club approximate squad value/budget (or empty string)",
  "homeIssuesAr": "concise Arabic phrase describing main verified current sporting/tactical/financial issues facing ${q.home}",
  "awayIssuesAr": "concise Arabic phrase describing main verified current sporting/tactical/financial issues facing ${q.away}",
  "homeInjuries": ["up to 3 verified current injured or suspended players of ${q.home} in Arabic e.g. اسم اللاعب (نوع الغياب) — empty array if none confirmed"],
  "awayInjuries": ["up to 3 verified current injured or suspended players of ${q.away} in Arabic — empty array if none confirmed"]
}`;
        const response = await textAi.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            tools: [{ googleSearch: {} }],
          },
        });

        const text = response.text || '';
        searchParsed = extractJsonBlock(text);

        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        for (const ch of chunks) {
          const web = (ch as { web?: { uri?: string; title?: string } }).web;
          if (web?.uri && web?.title) {
            verifiedSources.push({ title: web.title, uri: web.uri });
          }
        }
      } catch (err) {
        if (isQuotaOrRateError(err)) {
          matchContextSearchCooldownUntil = Date.now() + parseRetryAfterMs(err);
        }
      }
    }

    const asCleanStr = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
    const asCleanArr = (v: unknown): string[] =>
      Array.isArray(v)
        ? v
            .filter((item): item is string => typeof item === 'string')
            .map((item) => item.trim())
            .filter(Boolean)
            .slice(0, 3)
        : [];

    const searchHomeInj = asCleanArr(searchParsed?.homeInjuries);
    const searchAwayInj = asCleanArr(searchParsed?.awayInjuries);

    const mergeUnique = (primary: string[], secondary: string[]) => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const item of [...primary, ...secondary]) {
        const key = item.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(item);
        }
      }
      return out.slice(0, 3);
    };

    const homeInjuries = mergeUnique(espnResult.homeInjuries, searchHomeInj);
    const awayInjuries = mergeUnique(espnResult.awayInjuries, searchAwayInj);

    const homeBudgetDisplay = asCleanStr(searchParsed?.homeBudgetDisplay);
    const awayBudgetDisplay = asCleanStr(searchParsed?.awayBudgetDisplay);
    const homeBudgetAr = asCleanStr(searchParsed?.homeBudgetAr);
    const awayBudgetAr = asCleanStr(searchParsed?.awayBudgetAr);

    const homeIssuesAr =
      asCleanStr(searchParsed?.homeIssuesAr) ||
      buildHonestStandingsIssueAr(q.homePlayed, q.homeGf, q.homeGa, q.homeRank);
    const awayIssuesAr =
      asCleanStr(searchParsed?.awayIssuesAr) ||
      buildHonestStandingsIssueAr(q.awayPlayed, q.awayGf, q.awayGa, q.awayRank);

    const usedSearch = Boolean(searchParsed);
    const sourceType: MatchContextIntel['sourceType'] =
      hasEspnInjuries && usedSearch
        ? 'espn_and_search'
        : usedSearch
          ? 'search'
          : hasEspnInjuries
            ? 'espn'
            : 'standings_derived';

    const payload: MatchContextIntel = {
      fixtureId: q.fixtureId,
      homeBudgetAr,
      awayBudgetAr,
      homeBudgetDisplay,
      awayBudgetDisplay,
      homeIssuesAr,
      awayIssuesAr,
      homeInjuries,
      awayInjuries,
      sourceType,
      verifiedSources: verifiedSources.slice(0, 4),
    };

    if (matchContextCache.size >= 150) {
      const oldest = matchContextCache.keys().next().value;
      if (oldest) matchContextCache.delete(oldest);
    }
    matchContextCache.set(cacheKey, {
      expiresAt: Date.now() + 30 * 60 * 1000,
      payload,
    });
    return payload;
  })();

  matchContextInFlight.set(cacheKey, task);
  try {
    return await task;
  } finally {
    matchContextInFlight.delete(cacheKey);
  }
}

const GLOBAL_COMPETITION_SLUGS: string[] = [
  // World & Continental
  'fifa.world',
  'fifa.cwc',
  'fifa.wwc',
  'fifa.worldq.uefa',
  'fifa.worldq.conmebol',
  'fifa.worldq.caf',
  'fifa.worldq.afc',
  'uefa.champions',
  'uefa.europa',
  'uefa.europa.conf',
  'uefa.super_cup',
  'uefa.nations',
  'uefa.euro',
  'caf.nations',
  'caf.champions',
  'caf.confed',
  'afc.champions',
  'afc.cup',
  'conmebol.libertadores',
  'conmebol.sudamericana',
  'conmebol.america',
  'concacaf.champions',
  'concacaf.gold',
  // Major Europe
  'esp.1',
  'esp.2',
  'esp.copa_del_rey',
  'esp.super_cup',
  'eng.1',
  'eng.2',
  'eng.fa',
  'eng.league_cup',
  'eng.trophy',
  'ita.1',
  'ita.2',
  'ita.coppa_italia',
  'ita.super_cup',
  'ger.1',
  'ger.2',
  'ger.dfb_pokal',
  'ger.super_cup',
  'fra.1',
  'fra.2',
  'fra.coupe_de_france',
  'fra.super_cup',
  // Arab World
  'tun.1',
  'tun.cup',
  'tun.supercup',
  'tun.2a',
  'tun.2b',
  'egy.1',
  'egy.cup',
  'mar.1',
  'ksa.1',
  'qat.1',
  'irq.1',
  'jor.1',
  'kuw.1',
  'bhr.1',
  'omn.1',
  // Africa
  'rsa.1',
  'nga.1',
  // Rest of Europe
  'por.1',
  'ned.1',
  'bel.1',
  'tur.1',
  'sco.1',
  'aut.1',
  'sui.1',
  'den.1',
  'nor.1',
  'swe.1',
  'pol.1',
  'cze.1',
  'rou.1',
  'srb.1',
  'ukr.1',
  'hun.1',
  'gre.1',
  'rus.1',
  // Americas
  'bra.1',
  'arg.1',
  'usa.1',
  'mex.1',
  'col.1',
  'chi.1',
  'uru.1',
  'ecu.1',
  'per.1',
  'par.1',
  'bol.1',
  'ven.1',
  // Asia & Oceania
  'jpn.1',
  'aus.1',
  'chn.1',
  'ind.1',
  'tha.1',
  'mys.1',
  'idn.1',
];

function americanToDecimal(raw: string | number | undefined | null): string | null {
  if (raw === undefined || raw === null || raw === '') return null;
  const num = typeof raw === 'number' ? raw : parseFloat(String(raw).replace('+', ''));
  if (!Number.isFinite(num) || num === 0) return null;
  const dec = num > 0 ? 1 + num / 100 : 1 + 100 / Math.abs(num);
  return dec.toFixed(2);
}

function factorial(n: number): number {
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function poissonPmf(k: number, lambda: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k);
}

interface AlternativePick {
  code: string;
  market: 'result' | 'double_chance' | 'dnb' | 'goals' | 'btts' | 'team_goals';
  prob: number;
  fairOdd: number;
  isStrong: boolean;
}

interface ConfidenceFactors {
  entropyCertainty: number;
  dataQuality: number;
  marketAgreement: number | null;
  marginScore: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function formBonus(form: string | undefined): number {
  if (!form) return 1.0;
  const chars = form.slice(-5).toUpperCase();
  if (chars.length === 0) return 1.0;
  let weighted = 0;
  let totalWeight = 0;
  for (let i = 0; i < chars.length; i++) {
    const weight = 0.7 + (i / Math.max(1, chars.length - 1)) * 0.6;
    const ch = chars[i];
    const pts = ch === 'W' ? 1 : ch === 'D' ? 0.38 : 0;
    weighted += pts * weight;
    totalWeight += weight;
  }
  const ratio = totalWeight > 0 ? weighted / totalWeight : 0.5;
  return 0.88 + ratio * 0.24;
}

function parseRecordStrength(records: Array<{ summary?: string }> | undefined): number | null {
  const summary = records?.[0]?.summary;
  if (!summary) return null;
  const parts = summary.split('-').map((n) => parseInt(n, 10));
  if (parts.length < 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const [w, d, l] = parts;
  const total = w + d + l;
  if (total <= 0) return null;
  const ppg = (w * 3 + d) / total;
  return 0.76 + (ppg / 3) * 0.56;
}

function estimateRemainingFraction(isInPlay: boolean, statusDetail: string): number {
  if (!isInPlay) return 1.0;
  const upper = statusDetail.toUpperCase();
  if (upper.includes('HT')) return 0.5;
  if (upper.includes('ET')) return 0.16;
  if (upper.includes('PEN')) return 0.05;
  const minMatch = statusDetail.match(/(\d+)/);
  if (minMatch) {
    const mins = parseInt(minMatch[1], 10);
    if (Number.isFinite(mins)) {
      return clamp((90 - Math.min(88, mins)) / 90, 0.04, 0.96);
    }
  }
  return 0.45;
}

function getLiveStatNumber(
  competitor: Record<string, unknown>,
  statName: string
): number | null {
  const stats = competitor.statistics as Array<{ name?: string; displayValue?: string }> | undefined;
  const found = stats?.find((s) => s.name === statName);
  if (!found?.displayValue) return null;
  const parsed = parseFloat(found.displayValue);
  return Number.isFinite(parsed) ? parsed : null;
}

function dixonColesTau(h: number, a: number, lamH: number, lamA: number, rho = -0.09): number {
  if (h === 0 && a === 0) return clamp(1 - lamH * lamA * rho, 0.55, 1.45);
  if (h === 1 && a === 0) return clamp(1 + lamA * rho, 0.55, 1.45);
  if (h === 0 && a === 1) return clamp(1 + lamH * rho, 0.55, 1.45);
  if (h === 1 && a === 1) return clamp(1 - rho, 0.55, 1.45);
  return 1.0;
}

function computeEnhancedPredictions(params: {
  homeTeam: TeamStanding | undefined;
  awayTeam: TeamStanding | undefined;
  leagueAvgGoalsPerTeam: number;
  homeForm?: string;
  awayForm?: string;
  homeRecordStr?: number | null;
  awayRecordStr?: number | null;
  parsedOdds: { home: string; draw: string; away: string } | null;
  isInPlay: boolean;
  statusDetail: string;
  liveHomeGoals: number;
  liveAwayGoals: number;
  homeSog: number | null;
  awaySog: number | null;
}) {
  const {
    homeTeam,
    awayTeam,
    leagueAvgGoalsPerTeam,
    homeForm,
    awayForm,
    homeRecordStr,
    awayRecordStr,
    parsedOdds,
    isInPlay,
    statusDetail,
    liveHomeGoals,
    liveAwayGoals,
    homeSog,
    awaySog,
  } = params;

  const avg = leagueAvgGoalsPerTeam > 0 ? leagueAvgGoalsPerTeam : 1.35;
  const priorMatches = 5;

  const homeAtt =
    homeTeam && homeTeam.played > 0
      ? (homeTeam.goalsFor + priorMatches * avg) / (homeTeam.played + priorMatches) / avg
      : (homeRecordStr ?? 1.0);
  const homeDef =
    homeTeam && homeTeam.played > 0
      ? (homeTeam.goalsAgainst + priorMatches * avg) / (homeTeam.played + priorMatches) / avg
      : 1 / (homeRecordStr ?? 1.0);

  const awayAtt =
    awayTeam && awayTeam.played > 0
      ? (awayTeam.goalsFor + priorMatches * avg) / (awayTeam.played + priorMatches) / avg
      : (awayRecordStr ?? 1.0);
  const awayDef =
    awayTeam && awayTeam.played > 0
      ? (awayTeam.goalsAgainst + priorMatches * avg) / (awayTeam.played + priorMatches) / avg
      : 1 / (awayRecordStr ?? 1.0);

  // Standings PPG & Goal-Difference power signal
  const homePpg =
    homeTeam && homeTeam.played > 0 ? homeTeam.points / homeTeam.played : 1.38;
  const awayPpg =
    awayTeam && awayTeam.played > 0 ? awayTeam.points / awayTeam.played : 1.38;
  const ppgDiff = homePpg - awayPpg; // typically -2.0 .. +2.0

  const homeGdRate =
    homeTeam && homeTeam.played > 0 ? homeTeam.goalDiff / homeTeam.played : 0;
  const awayGdRate =
    awayTeam && awayTeam.played > 0 ? awayTeam.goalDiff / awayTeam.played : 0;
  const gdDiff = homeGdRate - awayGdRate;

  const homePowerBoost = clamp(1 + ppgDiff * 0.08 + gdDiff * 0.04, 0.82, 1.24);
  const awayPowerBoost = clamp(1 - ppgDiff * 0.08 - gdDiff * 0.04, 0.82, 1.24);

  const homeAdvantage = 1.13;
  const awayFactor = 0.91;

  const preLambdaHome = clamp(
    avg * homeAtt * awayDef * homeAdvantage * formBonus(homeForm) * homePowerBoost,
    0.35,
    3.65
  );
  const preLambdaAway = clamp(
    avg * awayAtt * homeDef * awayFactor * formBonus(awayForm) * awayPowerBoost,
    0.3,
    3.45
  );

  // Live in-play adjustment for remaining match fraction & shots on target pressure
  const remFrac = estimateRemainingFraction(isInPlay, statusDetail);
  let sogHomeFactor = 1.0;
  let sogAwayFactor = 1.0;
  if (isInPlay && homeSog !== null && awaySog !== null) {
    const sogDiff = homeSog - awaySog;
    sogHomeFactor = clamp(1 + sogDiff * 0.035, 0.82, 1.22);
    sogAwayFactor = clamp(1 - sogDiff * 0.035, 0.82, 1.22);
  }

  const lambdaHome = isInPlay ? clamp(preLambdaHome * remFrac * sogHomeFactor, 0.04, 2.8) : preLambdaHome;
  const lambdaAway = isInPlay ? clamp(preLambdaAway * remFrac * sogAwayFactor, 0.04, 2.6) : preLambdaAway;

  const maxGoals = 8;
  const scoreMatrix: number[][] = [];
  let gridTotal = 0;

  for (let h = 0; h <= maxGoals; h++) {
    scoreMatrix[h] = [];
    const ph = poissonPmf(h, lambdaHome);
    for (let a = 0; a <= maxGoals; a++) {
      const pa = poissonPmf(a, lambdaAway);
      const tau = isInPlay ? 1.0 : dixonColesTau(h, a, lambdaHome, lambdaAway);
      const cell = ph * pa * tau;
      scoreMatrix[h][a] = cell;
      gridTotal += cell;
    }
  }

  let pModelHome = 0;
  let pModelDraw = 0;
  let pModelAway = 0;
  let pOver15 = 0;
  let pOver25 = 0;
  let pUnder35 = 0;
  let pGG = 0;
  let pHomeScore = 0;
  let pAwayScore = 0;

  for (let h = 0; h <= maxGoals; h++) {
    for (let a = 0; a <= maxGoals; a++) {
      const prob = scoreMatrix[h][a] / (gridTotal || 1);
      const totalH = (isInPlay ? liveHomeGoals : 0) + h;
      const totalA = (isInPlay ? liveAwayGoals : 0) + a;
      const totalGoals = totalH + totalA;

      if (totalH > totalA) pModelHome += prob;
      else if (totalH === totalA) pModelDraw += prob;
      else pModelAway += prob;

      if (totalGoals >= 2) pOver15 += prob;
      if (totalGoals >= 3) pOver25 += prob;
      if (totalGoals <= 3) pUnder35 += prob;
      if (totalH >= 1 && totalA >= 1) pGG += prob;
      if (totalH >= 1) pHomeScore += prob;
      if (totalA >= 1) pAwayScore += prob;
    }
  }

  // Blend with vig-removed market implied probabilities (when pre-match odds exist)
  let pHome = pModelHome;
  let pDraw = pModelDraw;
  let pAway = pModelAway;
  let marketAgreement: number | null = null;

  const minPlayed = Math.min(homeTeam?.played ?? 0, awayTeam?.played ?? 0);
  if (parsedOdds && !isInPlay) {
    const hOdd = parseFloat(parsedOdds.home);
    const dOdd = parseFloat(parsedOdds.draw);
    const aOdd = parseFloat(parsedOdds.away);
    if (hOdd > 1 && dOdd > 1 && aOdd > 1) {
      const invSum = 1 / hOdd + 1 / dOdd + 1 / aOdd;
      const mktH = (1 / hOdd) / invSum;
      const mktD = (1 / dOdd) / invSum;
      const mktA = (1 / aOdd) / invSum;

      const tvd = 0.5 * (Math.abs(pModelHome - mktH) + Math.abs(pModelDraw - mktD) + Math.abs(pModelAway - mktA));
      marketAgreement = Math.round(clamp(1 - tvd * 2.1, 0, 1) * 100);

      const modelWeight = minPlayed >= 6 ? 0.66 : 0.42;
      const marketWeight = 1 - modelWeight;

      pHome = modelWeight * pModelHome + marketWeight * mktH;
      pDraw = modelWeight * pModelDraw + marketWeight * mktD;
      pAway = modelWeight * pModelAway + marketWeight * mktA;
    }
  }

  const totalP = pHome + pDraw + pAway || 1;
  pHome /= totalP;
  pDraw /= totalP;
  pAway /= totalP;

  const homePct = Math.round(pHome * 100);
  const drawPct = Math.round(pDraw * 100);
  const awayPct = Math.max(0, 100 - homePct - drawPct);

  const pct1X = homePct + drawPct;
  const pctX2 = drawPct + awayPct;
  const pct12 = homePct + awayPct;
  const dnbDenom = Math.max(0.01, pHome + pAway);
  const pctDnb1 = Math.round((pHome / dnbDenom) * 100);
  const pctDnb2 = 100 - pctDnb1;

  const over15Pct = Math.round(pOver15 * 100);
  const over25Pct = Math.round(pOver25 * 100);
  const under25Pct = 100 - over25Pct;
  const under35Pct = Math.round(pUnder35 * 100);
  const ggPct = Math.round(pGG * 100);
  const ngPct = 100 - ggPct;
  const homeScorePct = Math.round(pHomeScore * 100);
  const awayScorePct = Math.round(pAwayScore * 100);

  // Calibrated primary tip
  let shortTip = '1X';
  if (homePct >= 56 && homePct - Math.max(drawPct, awayPct) >= 18) shortTip = '1';
  else if (awayPct >= 56 && awayPct - Math.max(drawPct, homePct) >= 18) shortTip = '2';
  else if (pct1X >= 70 && homePct >= awayPct) shortTip = '1X';
  else if (pctX2 >= 70 && awayPct > homePct) shortTip = 'X2';
  else if (drawPct >= 35 && Math.abs(homePct - awayPct) <= 7) shortTip = 'X';
  else if (homePct >= 48 && homePct - awayPct >= 14) shortTip = '1';
  else if (awayPct >= 48 && awayPct - homePct >= 14) shortTip = '2';
  else shortTip = homePct >= awayPct ? '1X' : 'X2';

  const tipProb =
    shortTip === '1'
      ? homePct
      : shortTip === '2'
        ? awayPct
        : shortTip === '1X'
          ? pct1X
          : shortTip === 'X2'
            ? pctX2
            : drawPct;

  // Build rich alternative high-probability algorithmic markets
  const allOptions: AlternativePick[] = [
    {
      code: pct1X >= pctX2 ? '1X' : 'X2',
      market: 'double_chance',
      prob: Math.max(pct1X, pctX2),
      fairOdd: Number((100 / Math.max(1, Math.max(pct1X, pctX2))).toFixed(2)),
      isStrong: Math.max(pct1X, pctX2) >= 72,
    },
    {
      code: '12',
      market: 'double_chance',
      prob: pct12,
      fairOdd: Number((100 / Math.max(1, pct12)).toFixed(2)),
      isStrong: pct12 >= 74,
    },
    {
      code: pctDnb1 >= pctDnb2 ? 'DNB 1' : 'DNB 2',
      market: 'dnb',
      prob: Math.max(pctDnb1, pctDnb2),
      fairOdd: Number((100 / Math.max(1, Math.max(pctDnb1, pctDnb2))).toFixed(2)),
      isStrong: Math.max(pctDnb1, pctDnb2) >= 68,
    },
    {
      code: 'Over 1.5',
      market: 'goals',
      prob: over15Pct,
      fairOdd: Number((100 / Math.max(1, over15Pct)).toFixed(2)),
      isStrong: over15Pct >= 72,
    },
    {
      code: 'Under 3.5',
      market: 'goals',
      prob: under35Pct,
      fairOdd: Number((100 / Math.max(1, under35Pct)).toFixed(2)),
      isStrong: under35Pct >= 74,
    },
    {
      code: over25Pct >= under25Pct ? 'Over 2.5' : 'Under 2.5',
      market: 'goals',
      prob: Math.max(over25Pct, under25Pct),
      fairOdd: Number((100 / Math.max(1, Math.max(over25Pct, under25Pct))).toFixed(2)),
      isStrong: Math.max(over25Pct, under25Pct) >= 66,
    },
    {
      code: ggPct >= ngPct ? 'GG' : 'NG',
      market: 'btts',
      prob: Math.max(ggPct, ngPct),
      fairOdd: Number((100 / Math.max(1, Math.max(ggPct, ngPct))).toFixed(2)),
      isStrong: Math.max(ggPct, ngPct) >= 66,
    },
    {
      code: homeScorePct >= awayScorePct ? 'Home +0.5' : 'Away +0.5',
      market: 'team_goals',
      prob: Math.max(homeScorePct, awayScorePct),
      fairOdd: Number((100 / Math.max(1, Math.max(homeScorePct, awayScorePct))).toFixed(2)),
      isStrong: Math.max(homeScorePct, awayScorePct) >= 75,
    },
  ];

  // Select diverse top 4 algorithmic alternatives (not duplicating exact shortTip)
  const sortedOptions = allOptions
    .filter((o) => o.code !== shortTip)
    .sort((a, b) => b.prob - a.prob);

  const pickedAlternatives: AlternativePick[] = [];
  const usedMarkets = new Set<string>();

  for (const opt of sortedOptions) {
    if (pickedAlternatives.length >= 4) break;
    if (!usedMarkets.has(opt.market) || opt.prob >= 76) {
      pickedAlternatives.push(opt);
      usedMarkets.add(opt.market);
    }
  }
  for (const opt of sortedOptions) {
    if (pickedAlternatives.length >= 4) break;
    if (!pickedAlternatives.some((p) => p.code === opt.code)) {
      pickedAlternatives.push(opt);
    }
  }

  const bestSafePick =
    sortedOptions[0] && sortedOptions[0].prob > tipProb
      ? sortedOptions[0]
      : {
          code: shortTip,
          market: shortTip.length === 1 ? ('result' as const) : ('double_chance' as const),
          prob: tipProb,
          fairOdd: Number((100 / Math.max(1, tipProb)).toFixed(2)),
          isStrong: tipProb >= 70,
        };

  // Confidence / Certainty Engine (sensitive to entropy, margin, data richness, and market agreement)
  const safeP = (x: number) => Math.max(0.001, x);
  const shannon =
    -(pHome * Math.log(safeP(pHome)) + pDraw * Math.log(safeP(pDraw)) + pAway * Math.log(safeP(pAway))) /
    Math.log(3);
  const entropyCertainty = Math.round(clamp(1 - shannon, 0, 1) * 100);
  const marginScore = Math.round(clamp(Math.abs(homePct - awayPct) * 2.2, 0, 100));

  let dataQuality = 38;
  if (isInPlay) {
    dataQuality = 90;
  } else if (minPlayed >= 8) {
    dataQuality = 94;
  } else if (minPlayed >= 4) {
    dataQuality = 76;
  } else if (homeRecordStr !== null || awayRecordStr !== null || homeForm || awayForm) {
    dataQuality = 58;
  }

  const marketScore = marketAgreement !== null ? marketAgreement : 70;
  const rawConfidence =
    tipProb * 0.44 +
    (entropyCertainty * 0.5 + marginScore * 0.5) * 0.28 +
    dataQuality * 0.14 +
    marketScore * 0.14;

  const confidenceScore = Math.round(clamp(rawConfidence, 15, 98));
  const isStrongConfidence =
    confidenceScore >= 64 &&
    tipProb >= 62 &&
    dataQuality >= 50 &&
    (marketAgreement === null || marketAgreement >= 46);

  const confidenceFactors: ConfidenceFactors = {
    entropyCertainty,
    dataQuality,
    marketAgreement,
    marginScore,
  };

  const totalXgH = Number(((isInPlay ? liveHomeGoals : 0) + lambdaHome).toFixed(2));
  const totalXgA = Number(((isInPlay ? liveAwayGoals : 0) + lambdaAway).toFixed(2));

  return {
    homePct,
    drawPct,
    awayPct,
    shortTip,
    predictionGG: ggPct >= 50 ? 'GG' : 'NG',
    predictionOU: over25Pct >= 50 ? 'Over 2.5' : 'Under 2.5',
    lambdaHome: totalXgH,
    lambdaAway: totalXgA,
    confidenceScore,
    confidenceLevel: isStrongConfidence ? ('strong' as const) : ('uncertain' as const),
    confidenceFactors,
    bestSafePick,
    alternativePicks: pickedAlternatives,
    probOver15: over15Pct,
    probOver25: over25Pct,
    probUnder35: under35Pct,
    probGG: ggPct,
  };
}

function getStat(stats: EspnStat[], name: string): number {
  const found = stats.find((s) => s.name === name);
  return typeof found?.value === 'number' ? found.value : 0;
}

function normalizeStandingEntries(rawEntries: EspnStandingEntry[]): TeamStanding[] {
  return rawEntries
    .map((entry, idx) => {
      const played = getStat(entry.stats, 'gamesPlayed');
      const wins = getStat(entry.stats, 'wins');
      const draws = getStat(entry.stats, 'ties');
      const losses = getStat(entry.stats, 'losses');
      const goalsFor = getStat(entry.stats, 'pointsFor');
      const goalsAgainst = getStat(entry.stats, 'pointsAgainst');
      const goalDiff = getStat(entry.stats, 'pointDifferential');
      const points = getStat(entry.stats, 'points');
      const rank = getStat(entry.stats, 'rank') || idx + 1;

      return {
        id: entry.team.id,
        rank,
        name: entry.team.displayName,
        shortName: entry.team.shortDisplayName || entry.team.displayName,
        logo: entry.team.logos?.[0]?.href || '',
        played,
        wins,
        draws,
        losses,
        goalsFor,
        goalsAgainst,
        goalDiff,
        points,
      };
    })
    .sort((a, b) => a.rank - b.rank || b.points - a.points);
}

const LIVESCORE_STAGE_MAP: Record<
  string,
  { country: string; stage: string; leagueName: string; leagueLogo: string }
> = {
  'tun.1': {
    country: 'tunisia',
    stage: 'ligue-i',
    leagueName: 'Tunisian Ligue Professionnelle 1',
    leagueLogo: 'https://r2.thesportsdb.com/images/media/league/badge/nafgck1791695405.png',
  },
  'tun.cup': {
    country: 'tunisia',
    stage: 'cup',
    leagueName: 'Tunisian Cup',
    leagueLogo: '',
  },
  'tun.supercup': {
    country: 'tunisia',
    stage: 'super-cup',
    leagueName: 'Tunisian Super Cup',
    leagueLogo: '',
  },
  'tun.2a': {
    country: 'tunisia',
    stage: 'ligue-2-group-a',
    leagueName: 'Tunisian Ligue 2 — Group A',
    leagueLogo: '',
  },
  'tun.2b': {
    country: 'tunisia',
    stage: 'ligue-2-group-b',
    leagueName: 'Tunisian Ligue 2 — Group B',
    leagueLogo: '',
  },
  'egy.1': {
    country: 'egypt',
    stage: 'premier-league',
    leagueName: 'Egyptian Premier League',
    leagueLogo: '',
  },
  'egy.cup': {
    country: 'egypt',
    stage: 'cup',
    leagueName: 'Egypt Cup',
    leagueLogo: '',
  },
  'mar.1': {
    country: 'morocco',
    stage: 'botola-pro',
    leagueName: 'Moroccan Botola Pro',
    leagueLogo: '',
  },
  'qat.1': {
    country: 'qatar',
    stage: 'qatar-stars-league',
    leagueName: 'Qatar Stars League',
    leagueLogo: '',
  },
  'irq.1': {
    country: 'iraq',
    stage: 'iraq-stars-league',
    leagueName: 'Iraq Stars League',
    leagueLogo: '',
  },
  'jor.1': {
    country: 'jordan',
    stage: 'pro-league',
    leagueName: 'Jordanian Pro League',
    leagueLogo: '',
  },
  'kuw.1': {
    country: 'kuwait',
    stage: 'premier-league',
    leagueName: 'Kuwaiti Premier League',
    leagueLogo: '',
  },
  'bhr.1': {
    country: 'bahrain',
    stage: 'premier-league',
    leagueName: 'Bahraini Premier League',
    leagueLogo: '',
  },
  'omn.1': {
    country: 'oman',
    stage: 'professional-league',
    leagueName: 'Oman Professional League',
    leagueLogo: '',
  },
  'pol.1': {
    country: 'poland',
    stage: 'ekstraklasa',
    leagueName: 'Polish Ekstraklasa',
    leagueLogo: '',
  },
  'srb.1': {
    country: 'serbia',
    stage: 'super-liga',
    leagueName: 'Serbian SuperLiga',
    leagueLogo: '',
  },
  'ukr.1': {
    country: 'ukraine',
    stage: 'premier-league',
    leagueName: 'Ukrainian Premier League',
    leagueLogo: '',
  },
  'hun.1': {
    country: 'hungary',
    stage: 'nb-i',
    leagueName: 'Hungarian NB I',
    leagueLogo: '',
  },
};

function parseLiveScoreDateIso(esd: unknown, fallbackDate: string): string {
  const s = String(esd ?? '');
  if (/^\d{14}$/.test(s)) {
    const y = s.slice(0, 4);
    const m = s.slice(4, 6);
    const d = s.slice(6, 8);
    const hh = s.slice(8, 10);
    const mm = s.slice(10, 12);
    const ss = s.slice(12, 14);
    return `${y}-${m}-${d}T${hh}:${mm}:${ss}Z`;
  }
  return `${fallbackDate}T14:00:00Z`;
}

async function fetchLiveScoreCompetitionData(slug: string): Promise<CompetitionPayload> {
  const now = Date.now();
  const cached = competitionCache.get(slug);
  if (cached && cached.expiresAt > now) {
    return cached.payload;
  }

  const meta = LIVESCORE_STAGE_MAP[slug];
  const todayStr = new Date().toISOString().slice(0, 10);

  const res = await fetch(
    `https://prod-public-api.livescore.com/v1/api/app/stage/soccer/${encodeURIComponent(meta.country)}/${encodeURIComponent(meta.stage)}/0`
  );
  if (!res.ok) {
    throw new Error(`LiveScore error for ${slug}: ${res.status}`);
  }

  const json = (await res.json()) as {
    Stages?: Array<{
      Snm?: string;
      Events?: Array<Record<string, unknown>>;
      LeagueTable?: {
        L?: Array<{
          Tables?: Array<{
            team?: Array<Record<string, unknown>>;
          }>;
        }>;
      };
    }>;
  };

  const stageObj = json.Stages?.[0];
  const leagueName = String(stageObj?.Snm || meta.leagueName);
  const rawTables = stageObj?.LeagueTable?.L?.[0]?.Tables ?? [];

  const standingsGroups: StandingsGroup[] = rawTables
    .map((tbl, idx) => {
      const entries: TeamStanding[] = (tbl.team ?? [])
        .map((row, rowIdx) => {
          const img = typeof row.Img === 'string' && row.Img ? `https://lsm-static-prod.livescore.com/medium/${row.Img}` : '';
          return {
            id: String(row.Tid ?? row.Tnm ?? rowIdx),
            rank: Number(row.rnk ?? rowIdx + 1),
            name: String(row.Tnm ?? ''),
            shortName: String(row.Tnm ?? ''),
            logo: img,
            played: Number(row.pld ?? 0),
            wins: Number(row.win ?? 0),
            draws: Number(row.drw ?? 0),
            losses: Number(row.lst ?? 0),
            goalsFor: Number(row.gf ?? 0),
            goalsAgainst: Number(row.ga ?? 0),
            goalDiff: Number(row.gd ?? 0),
            points: Number(row.pts ?? 0),
          };
        })
        .sort((a, b) => a.rank - b.rank || b.points - a.points);

      return {
        slug,
        groupName: rawTables.length > 1 ? `${leagueName} (${idx + 1})` : leagueName,
        entries,
      };
    })
    .filter((g) => g.entries.length > 0);

  const standingsMap = new Map<string, TeamStanding>();
  let totalGoalsLeague = 0;
  let totalTeamMatches = 0;
  for (const grp of standingsGroups) {
    for (const s of grp.entries) {
      standingsMap.set(s.id, s);
      standingsMap.set(s.name.toLowerCase(), s);
      totalGoalsLeague += s.goalsFor;
      totalTeamMatches += s.played;
    }
  }
  const leagueAvgGoalsPerTeam =
    totalTeamMatches > 0 ? totalGoalsLeague / totalTeamMatches : 1.18;

  const rawEvents = stageObj?.Events ?? [];

  // Compute recent 5-match form per team from finished events
  const teamFormMap = new Map<string, string>();
  const finishedSorted = rawEvents
    .filter((e) => {
      const eps = String(e.Eps ?? '');
      return eps === 'FT' || eps === 'AET' || eps === 'AP';
    })
    .sort((a, b) => String(a.Esd ?? '').localeCompare(String(b.Esd ?? '')));

  for (const ev of finishedSorted) {
    const t1 = (ev.T1 as Array<Record<string, unknown>> | undefined)?.[0];
    const t2 = (ev.T2 as Array<Record<string, unknown>> | undefined)?.[0];
    if (!t1 || !t2) continue;
    const hId = String(t1.ID ?? t1.Nm ?? '');
    const aId = String(t2.ID ?? t2.Nm ?? '');
    const hScore = Number(ev.Tr1 ?? 0);
    const aScore = Number(ev.Tr2 ?? 0);
    const hChar = hScore > aScore ? 'W' : hScore === aScore ? 'D' : 'L';
    const aChar = aScore > hScore ? 'W' : aScore === hScore ? 'D' : 'L';
    teamFormMap.set(hId, ((teamFormMap.get(hId) ?? '') + hChar).slice(-5));
    teamFormMap.set(aId, ((teamFormMap.get(aId) ?? '') + aChar).slice(-5));
  }

  // Keep recent finished (last 18 days) + live + upcoming (next 35 days)
  const nowMs = Date.now();
  const minWindowMs = nowMs - 18 * 24 * 60 * 60 * 1000;
  const maxWindowMs = nowMs + 35 * 24 * 60 * 60 * 1000;

  const allParsed = rawEvents
    .map((ev) => {
      const fixtureId = Number(ev.Eid);
      const t1 = (ev.T1 as Array<Record<string, unknown>> | undefined)?.[0];
      const t2 = (ev.T2 as Array<Record<string, unknown>> | undefined)?.[0];
      if (!Number.isFinite(fixtureId) || !t1 || !t2) return null;

      const dateIso = parseLiveScoreDateIso(ev.Esd, todayStr);
      const ts = new Date(dateIso).getTime();
      const eps = String(ev.Eps ?? 'NS');
      const isFinished = eps === 'FT' || eps === 'AET' || eps === 'AP';
      const isUpcomingOrPostp = eps === 'NS' || eps === 'Postp.' || eps === 'Canc.' || eps === 'TBA';
      const isInPlay = !isFinished && !isUpcomingOrPostp;

      return { ev, fixtureId, t1, t2, dateIso, ts, eps, isFinished, isInPlay };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.ts - b.ts);

  let selected = allParsed.filter(
    (x) => x.isInPlay || (x.ts >= minWindowMs && x.ts <= maxWindowMs)
  );
  if (selected.length === 0 && allParsed.length > 0) {
    const recentDone = allParsed.filter((x) => x.isFinished).slice(-8);
    const nextUp = allParsed.filter((x) => !x.isFinished).slice(0, 16);
    selected = [...recentDone, ...nextUp];
  }

  const matches: Array<Record<string, unknown>> = selected.map((item) => {
    const { ev, fixtureId, t1, t2, dateIso, eps, isFinished, isInPlay } = item;
    const homeName = String(t1.Nm ?? '');
    const awayName = String(t2.Nm ?? '');
    const homeId = String(t1.ID ?? '');
    const awayId = String(t2.ID ?? '');

    const homeStanding =
      standingsMap.get(homeId) ?? standingsMap.get(homeName.toLowerCase());
    const awayStanding =
      standingsMap.get(awayId) ?? standingsMap.get(awayName.toLowerCase());

    const homeForm = teamFormMap.get(homeId) ?? teamFormMap.get(homeName);
    const awayForm = teamFormMap.get(awayId) ?? teamFormMap.get(awayName);

    const liveHomeGoals = isInPlay ? Number(ev.Tr1 ?? 0) : 0;
    const liveAwayGoals = isInPlay ? Number(ev.Tr2 ?? 0) : 0;

    const pred = computeEnhancedPredictions({
      homeTeam: homeStanding,
      awayTeam: awayStanding,
      leagueAvgGoalsPerTeam,
      homeForm,
      awayForm,
      homeRecordStr: null,
      awayRecordStr: null,
      parsedOdds: null,
      isInPlay,
      statusDetail: eps,
      liveHomeGoals,
      liveAwayGoals,
      homeSog: null,
      awaySog: null,
    });

    const adviceSide =
      pred.shortTip === '1'
        ? homeName
        : pred.shortTip === '2'
          ? awayName
          : pred.shortTip === '1X'
            ? `${homeName} / Draw`
            : pred.shortTip === 'X2'
              ? `Draw / ${awayName}`
              : 'Draw';

    const homeLogo =
      typeof t1.Img === 'string' && t1.Img
        ? `https://lsm-static-prod.livescore.com/medium/${t1.Img}`
        : homeStanding?.logo ?? '';
    const awayLogo =
      typeof t2.Img === 'string' && t2.Img
        ? `https://lsm-static-prod.livescore.com/medium/${t2.Img}`
        : awayStanding?.logo ?? '';

    return {
      fixture_id: fixtureId,
      date: dateIso,
      league: leagueName,
      competition_slug: slug,
      league_logo: meta.leagueLogo,
      home_team: homeName,
      home_logo: homeLogo,
      away_team: awayName,
      away_logo: awayLogo,
      prediction_1x2: pred.shortTip,
      short_tip: pred.shortTip,
      percent_home: `${pred.homePct}%`,
      percent_draw: `${pred.drawPct}%`,
      percent_away: `${pred.awayPct}%`,
      prediction_gg: pred.predictionGG,
      prediction_ou: pred.predictionOU,
      advice: `Poisson xG (${pred.lambdaHome} - ${pred.lambdaAway}) · ${adviceSide}`,
      odds: null,
      status: isFinished ? 'Finished' : isInPlay ? 'In Play' : 'Pending',
      status_detail: eps === 'NS' ? '' : eps,
      home_goals: isFinished || isInPlay ? Number(ev.Tr1 ?? 0) : null,
      away_goals: isFinished || isInPlay ? Number(ev.Tr2 ?? 0) : null,
      confidence_score: pred.confidenceScore,
      confidence_level: pred.confidenceLevel,
      confidence_factors: pred.confidenceFactors,
      best_safe_pick: pred.bestSafePick,
      alternative_picks: pred.alternativePicks,
      expected_goals_home: pred.lambdaHome,
      expected_goals_away: pred.lambdaAway,
      prob_over_15: pred.probOver15,
      prob_over_25: pred.probOver25,
      prob_under_35: pred.probUnder35,
      prob_gg: pred.probGG,
    };
  });

  const payload: CompetitionPayload = {
    slug,
    leagueName,
    leagueLogo: meta.leagueLogo,
    seasonDisplay: '2026-2027',
    todayDate: todayStr,
    matches,
    standingsGroups,
    updatedAt: new Date().toISOString(),
  };

  competitionCache.set(slug, {
    expiresAt: now + 3 * 60 * 1000,
    payload,
  });

  return payload;
}

async function fetchCompetitionData(slug: string): Promise<CompetitionPayload> {
  if (slug in LIVESCORE_STAGE_MAP) {
    return fetchLiveScoreCompetitionData(slug);
  }
  const now = Date.now();
  const cached = competitionCache.get(slug);
  if (cached && cached.expiresAt > now) {
    return cached.payload;
  }

  const todayStr = new Date().toISOString().slice(0, 10);

  const [standingsRes, baseScoreboardRes] = await Promise.all([
    fetch(`https://site.api.espn.com/apis/v2/sports/soccer/${encodeURIComponent(slug)}/standings`),
    fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(slug)}/scoreboard`),
  ]);

  if (!baseScoreboardRes.ok) {
    throw new Error(`ESPN scoreboard error for ${slug}: ${baseScoreboardRes.status}`);
  }

  const standingsJson = standingsRes.ok ? await standingsRes.json() : null;
  const baseScoreboard = await baseScoreboardRes.json();

  const leagueObj = baseScoreboard?.leagues?.[0] ?? {};
  const leagueName = String(leagueObj.name ?? slug);
  const leagueLogo = String(leagueObj.logos?.[0]?.href ?? '');
  const seasonDisplay = String(leagueObj.season?.displayName ?? '');

  // Parse all standing groups (handles single table or multi-group cups/World Cup)
  const rawChildren: EspnStandingGroup[] = standingsJson?.children ?? [];
  const standingsGroups: StandingsGroup[] = rawChildren
    .map((child) => ({
      slug,
      groupName: String(child.name ?? leagueName),
      entries: normalizeStandingEntries(child.standings?.entries ?? []),
    }))
    .filter((g) => g.entries.length > 0);

  const standingsMap = new Map<string, TeamStanding>();
  let totalGoalsLeague = 0;
  let totalTeamMatches = 0;
  for (const grp of standingsGroups) {
    for (const s of grp.entries) {
      standingsMap.set(s.id, s);
      totalGoalsLeague += s.goalsFor;
      totalTeamMatches += s.played;
    }
  }
  const leagueAvgGoalsPerTeam =
    totalTeamMatches > 0 ? totalGoalsLeague / totalTeamMatches : 1.35;

  // Calendar: ESPN leagues with daily calendars provide ISO strings; tournaments (e.g., CAF/UEFA) use stage-list objects
  const calendar: unknown[] = Array.isArray(leagueObj.calendar) ? leagueObj.calendar : [];
  const isoDates = Array.from(
    new Set(
      calendar
        .filter((item): item is string => typeof item === 'string' && /^\d{4}-\d{2}-\d{2}/.test(item))
        .map((iso) => iso.slice(0, 10))
    )
  ).sort();

  let targetDates: string[] = [];
  if (isoDates.length > 1) {
    const sevenDaysAgoStr = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const recent7dPast = isoDates.filter((d) => d < todayStr && d >= sevenDaysAgoStr);
    const pastDates =
      recent7dPast.length > 0
        ? recent7dPast.slice(-7)
        : isoDates.filter((d) => d < todayStr).slice(-1);
    const currentAndFuture = isoDates.filter((d) => d >= todayStr).slice(0, 4);
    targetDates = Array.from(new Set([...pastDates, todayStr, ...currentAndFuture])).sort();
  } else {
    const pastDays = slug.startsWith('caf.') ? 14 : 10;
    const futureDays = slug.startsWith('caf.') ? 21 : 14;
    const sweepDates: string[] = [];
    for (let offset = -pastDays; offset <= futureDays; offset++) {
      sweepDates.push(new Date(now + offset * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
    }
    targetDates = sweepDates;
  }

  const eventCollections: Array<Array<Record<string, unknown>>> = [];
  const dateBatchSize = 12;
  for (let i = 0; i < targetDates.length; i += dateBatchSize) {
    const dateBatch = targetDates.slice(i, i + dateBatchSize);
    const batchResults = await Promise.all(
      dateBatch.map(async (d) => {
        const compact = d.replace(/-/g, '');
        try {
          const res = await fetch(
            `https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(slug)}/scoreboard?dates=${compact}`
          );
          if (!res.ok) return [];
          const json = await res.json();
          return (json.events ?? []) as Array<Record<string, unknown>>;
        } catch {
          return [];
        }
      })
    );
    eventCollections.push(...batchResults);
  }

  // Always include base scoreboard events as well so live/featured fixtures are never missed
  if (Array.isArray(baseScoreboard.events)) {
    eventCollections.push(baseScoreboard.events as Array<Record<string, unknown>>);
  }

  const matches: Array<Record<string, unknown>> = [];
  const seenIds = new Set<number>();

  for (const events of eventCollections) {
    for (const ev of events) {
      const fixtureId = Number(ev.id);
      if (!Number.isFinite(fixtureId) || seenIds.has(fixtureId)) continue;
      seenIds.add(fixtureId);

      const competitions = ev.competitions as Array<Record<string, unknown>> | undefined;
      const comp = competitions?.[0];
      if (!comp) continue;

      const competitors = (comp.competitors as Array<Record<string, unknown>>) ?? [];
      const homeComp = competitors.find((c) => c.homeAway === 'home');
      const awayComp = competitors.find((c) => c.homeAway === 'away');
      if (!homeComp || !awayComp) continue;

      const homeTeamObj = homeComp.team as Record<string, unknown>;
      const awayTeamObj = awayComp.team as Record<string, unknown>;
      const homeId = String(homeTeamObj.id ?? '');
      const awayId = String(awayTeamObj.id ?? '');

      const homeStanding = standingsMap.get(homeId);
      const awayStanding = standingsMap.get(awayId);
      const homeForm = typeof homeComp.form === 'string' ? homeComp.form : undefined;
      const awayForm = typeof awayComp.form === 'string' ? awayComp.form : undefined;
      const homeRec = parseRecordStrength(
        homeComp.records as Array<{ summary?: string }> | undefined
      );
      const awayRec = parseRecordStrength(
        awayComp.records as Array<{ summary?: string }> | undefined
      );

      const oddsArr = comp.odds as Array<Record<string, unknown>> | undefined;
      const firstOdds = oddsArr?.[0];
      let parsedOdds: { home: string; draw: string; away: string } | null = null;

      if (firstOdds) {
        const ml = firstOdds.moneyline as
          | Record<string, Record<string, Record<string, string>>>
          | undefined;
        const drawOddsObj = firstOdds.drawOdds as Record<string, number> | undefined;
        const hDec = americanToDecimal(ml?.home?.close?.odds ?? ml?.home?.open?.odds);
        const dDec = americanToDecimal(
          ml?.draw?.close?.odds ?? ml?.draw?.open?.odds ?? drawOddsObj?.moneyLine
        );
        const aDec = americanToDecimal(ml?.away?.close?.odds ?? ml?.away?.open?.odds);

        if (hDec && dDec && aDec) {
          parsedOdds = { home: hDec, draw: dDec, away: aDec };
        }
      }

      const statusObj = comp.status as Record<string, Record<string, string>> | undefined;
      const statusName = statusObj?.type?.name ?? 'STATUS_SCHEDULED';
      const statusDetail = statusObj?.type?.shortDetail ?? '';
      const isFinished =
        statusName === 'STATUS_FULL_TIME' ||
        statusName === 'STATUS_FINAL_PEN' ||
        statusName === 'STATUS_FINAL_AET';
      const isInPlay =
        statusName.includes('HALF') ||
        statusName === 'STATUS_IN_PROGRESS' ||
        statusName === 'STATUS_EXTRA_TIME' ||
        statusName === 'STATUS_PENALTIES';

      const liveHomeGoals = isInPlay ? Number(homeComp.score ?? 0) : 0;
      const liveAwayGoals = isInPlay ? Number(awayComp.score ?? 0) : 0;

      const pred = computeEnhancedPredictions({
        homeTeam: homeStanding,
        awayTeam: awayStanding,
        leagueAvgGoalsPerTeam,
        homeForm,
        awayForm,
        homeRecordStr: homeRec,
        awayRecordStr: awayRec,
        parsedOdds,
        isInPlay,
        statusDetail,
        liveHomeGoals,
        liveAwayGoals,
        homeSog: getLiveStatNumber(homeComp, 'shotsOnTarget'),
        awaySog: getLiveStatNumber(awayComp, 'shotsOnTarget'),
      });

      const dateIso = String(ev.date ?? `${todayStr}T00:00:00Z`);
      const homeName = String(homeTeamObj.displayName ?? '');
      const awayName = String(awayTeamObj.displayName ?? '');

      const adviceSide =
        pred.shortTip === '1'
          ? homeName
          : pred.shortTip === '2'
            ? awayName
            : pred.shortTip === '1X'
              ? `${homeName} / Draw`
              : pred.shortTip === 'X2'
                ? `Draw / ${awayName}`
                : 'Draw';

      matches.push({
        fixture_id: fixtureId,
        date: dateIso,
        league: leagueName,
        competition_slug: slug,
        league_logo: leagueLogo,
        home_team: homeName,
        home_logo: String(homeTeamObj.logo ?? homeStanding?.logo ?? ''),
        away_team: awayName,
        away_logo: String(awayTeamObj.logo ?? awayStanding?.logo ?? ''),
        prediction_1x2: pred.shortTip,
        short_tip: pred.shortTip,
        percent_home: `${pred.homePct}%`,
        percent_draw: `${pred.drawPct}%`,
        percent_away: `${pred.awayPct}%`,
        prediction_gg: pred.predictionGG,
        prediction_ou: pred.predictionOU,
        advice: `Poisson xG (${pred.lambdaHome} - ${pred.lambdaAway}) · ${adviceSide}`,
        odds: parsedOdds,
        status: isFinished ? 'Finished' : isInPlay ? 'In Play' : 'Pending',
        status_detail: statusDetail,
        home_goals: isFinished || isInPlay ? Number(homeComp.score ?? 0) : null,
        away_goals: isFinished || isInPlay ? Number(awayComp.score ?? 0) : null,
        confidence_score: pred.confidenceScore,
        confidence_level: pred.confidenceLevel,
        confidence_factors: pred.confidenceFactors,
        best_safe_pick: pred.bestSafePick,
        alternative_picks: pred.alternativePicks,
        expected_goals_home: pred.lambdaHome,
        expected_goals_away: pred.lambdaAway,
        prob_over_15: pred.probOver15,
        prob_over_25: pred.probOver25,
        prob_under_35: pred.probUnder35,
        prob_gg: pred.probGG,
      });
    }
  }

  matches.sort((a, b) => String(a.date).localeCompare(String(b.date)));

  const payload: CompetitionPayload = {
    slug,
    leagueName,
    leagueLogo,
    seasonDisplay,
    todayDate: todayStr,
    matches,
    standingsGroups,
    updatedAt: new Date().toISOString(),
  };

  competitionCache.set(slug, {
    expiresAt: now + 3 * 60 * 1000,
    payload,
  });

  return payload;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function fetchAllGlobalMatches(): Promise<CompetitionPayload> {
  const now = Date.now();
  if (globalMatchesCache && globalMatchesCache.expiresAt > now) {
    return globalMatchesCache.payload;
  }
  if (globalMatchesInFlight) {
    return globalMatchesInFlight;
  }

  globalMatchesInFlight = (async () => {
    const nowMs = Date.now();
    const todayStr = new Date(nowMs).toISOString().slice(0, 10);
    const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;
    const futureCutoffMs = nowMs + 2 * 60 * 60 * 1000;

    const payloads: CompetitionPayload[] = [];
    const batchSize = 14;

    for (let i = 0; i < GLOBAL_COMPETITION_SLUGS.length; i += batchSize) {
      const batch = GLOBAL_COMPETITION_SLUGS.slice(i, i + batchSize);
      const settled = await Promise.allSettled(
        batch.map((slug) => withTimeout(fetchCompetitionData(slug), 5500))
      );
      for (const r of settled) {
        if (r.status === 'fulfilled') {
          payloads.push(r.value);
        }
      }
    }

    const seenFixtures = new Set<number>();
    const allMatches: Array<Record<string, unknown>> = [];
    const seenGroups = new Set<string>();
    const allStandingsGroups: StandingsGroup[] = [];

    for (const p of payloads) {
      for (const grp of p.standingsGroups) {
        const key = `${grp.slug ?? p.slug}:${grp.groupName}`;
        if (!seenGroups.has(key) && grp.entries.length > 0) {
          seenGroups.add(key);
          allStandingsGroups.push(grp);
        }
      }

      for (const m of p.matches) {
        const fid = Number(m.fixture_id);
        if (!Number.isFinite(fid) || seenFixtures.has(fid)) continue;

        const status = String(m.status ?? 'Pending');
        if (status === 'Finished') {
          const ts = new Date(String(m.date ?? '')).getTime();
          if (!Number.isFinite(ts) || ts < sevenDaysAgoMs || ts > futureCutoffMs) {
            continue;
          }
        }

        seenFixtures.add(fid);
        allMatches.push(m);
      }
    }

    // Order: In Play first -> Upcoming (soonest first) -> Finished last 7d (most recent first)
    allMatches.sort((a, b) => {
      const rank = (s: unknown) => (s === 'In Play' ? 0 : s === 'Pending' ? 1 : 2);
      const ra = rank(a.status);
      const rb = rank(b.status);
      if (ra !== rb) return ra - rb;
      const ta = new Date(String(a.date ?? '')).getTime();
      const tb = new Date(String(b.date ?? '')).getTime();
      if (ra === 2) return tb - ta;
      return ta - tb;
    });

    const result: CompetitionPayload = {
      slug: 'all',
      leagueName: 'Global All Competitions',
      leagueLogo: '',
      seasonDisplay: '2025-2026',
      todayDate: todayStr,
      matches: allMatches,
      standingsGroups: allStandingsGroups,
      updatedAt: new Date().toISOString(),
    };

    globalMatchesCache = {
      expiresAt: Date.now() + 2 * 60 * 1000,
      payload: result,
    };

    return result;
  })();

  try {
    return await globalMatchesInFlight;
  } finally {
    globalMatchesInFlight = null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.post('/api/tts-tunisian', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const cleanText = sanitizeServerTunisianText(rawText);
    if (!cleanText || cleanText.length > 2000) {
      return res.status(400).json({ error: 'Invalid TTS text' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
    }

    const memCached = ttsAudioCache.get(cleanText);
    if (memCached) {
      res.setHeader('Content-Type', 'audio/wav');
      return res.send(memCached);
    }

    const diskCached = readTtsDiskCache(cleanText);
    if (diskCached) {
      ttsAudioCache.set(cleanText, diskCached);
      res.setHeader('Content-Type', 'audio/wav');
      return res.send(diskCached);
    }

    const saveAndSend = (wavBuffer: Buffer) => {
      if (ttsAudioCache.size >= 200) {
        const oldestKey = ttsAudioCache.keys().next().value;
        if (oldestKey) ttsAudioCache.delete(oldestKey);
      }
      ttsAudioCache.set(cleanText, wavBuffer);
      writeTtsDiskCache(cleanText, wavBuffer);
      res.setHeader('Content-Type', 'audio/wav');
      return res.send(wavBuffer);
    };

    const now = Date.now();
    let hitQuota = false;
    let maxCooldownSec = 90;
    let lastNonQuotaErr: unknown = null;

    for (const modelName of TTS_MODELS_PRIORITY) {
      const blockedUntil = ttsModelCooldownUntil.get(modelName) ?? 0;
      if (now < blockedUntil) {
        hitQuota = true;
        maxCooldownSec = Math.max(maxCooldownSec, Math.ceil((blockedUntil - now) / 1000));
        continue;
      }

      try {
        const response = await ttsAi.models.generateContent({
          model: modelName,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanText,
                  speechMetadata: {
                    style:
                      'Speak ONLY in authentic, pure Tunisian colloquial Arabic (الدارجة التونسية الشعبية). Confident, fluid Tunisian sports analyst narrating continuously with brisk rhythm and no long silent pauses between sentences. Strictly forbid French or English pronunciation; read every word and number in pure Tunisian Arabic.',
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Charon' },
              },
            },
          },
        });

        const base64Audio =
          response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
          continue;
        }

        return saveAndSend(Buffer.from(base64Audio, 'base64'));
      } catch (err) {
        if (isQuotaOrRateError(err)) {
          hitQuota = true;
          const retryMs = parseRetryAfterMs(err);
          ttsModelCooldownUntil.set(modelName, Date.now() + retryMs);
          maxCooldownSec = Math.max(maxCooldownSec, Math.ceil(retryMs / 1000));
          continue;
        }
        lastNonQuotaErr = err;
      }
    }

    // 3rd Fallback: Gemini 3.8 Live pure Tunisian Arabic voice synthesis
    const liveBlockedUntil = ttsModelCooldownUntil.get('gemini-3.8-live') ?? 0;
    if (now >= liveBlockedUntil) {
      try {
        const liveWav = await synthesizeViaGeminiLive(cleanText);
        return saveAndSend(liveWav);
      } catch (err) {
        if (isQuotaOrRateError(err)) {
          hitQuota = true;
          const retryMs = parseRetryAfterMs(err);
          ttsModelCooldownUntil.set('gemini-3.8-live', Date.now() + retryMs);
          maxCooldownSec = Math.max(maxCooldownSec, Math.ceil(retryMs / 1000));
        } else {
          lastNonQuotaErr = err;
        }
      }
    } else {
      hitQuota = true;
    }

    if (hitQuota && !lastNonQuotaErr) {
      res.setHeader('Retry-After', String(Math.min(maxCooldownSec, 120)));
      return res.status(429).json({
        error: 'Gemini TTS quota exhausted on free tier; client fallback active.',
        code: 'RESOURCE_EXHAUSTED',
        retryAfterSec: Math.min(maxCooldownSec, 120),
      });
    }

    if (lastNonQuotaErr) {
      console.warn('Gemini Tunisian TTS warning:', String(lastNonQuotaErr));
    }
    return res.status(502).json({ error: 'Failed to synthesize Tunisian speech' });
  });

  app.get('/api/all-matches', async (_req, res) => {
    try {
      const data = await fetchAllGlobalMatches();
      return res.json(data);
    } catch (err) {
      console.error('Failed to fetch global matches:', err);
      return res.status(502).json({
        error: 'Unable to fetch global matches across countries',
      });
    }
  });

  app.get('/api/competition', async (req, res) => {
    const slug = typeof req.query.slug === 'string' ? req.query.slug.trim() : 'esp.1';
    if (!/^[a-z0-9_.]+$/i.test(slug)) {
      return res.status(400).json({ error: 'Invalid competition slug' });
    }
    try {
      const data = await fetchCompetitionData(slug);
      return res.json(data);
    } catch (err) {
      console.error(`Failed to fetch competition ${slug}:`, err);
      return res.status(502).json({
        error: `Unable to fetch live data for ${slug}`,
      });
    }
  });

  app.get('/api/match-context', async (req, res) => {
    const fixtureId = typeof req.query.fixtureId === 'string' ? req.query.fixtureId.trim() : '';
    const slug = typeof req.query.slug === 'string' ? req.query.slug.trim() : '';
    const home = typeof req.query.home === 'string' ? req.query.home.trim() : '';
    const away = typeof req.query.away === 'string' ? req.query.away.trim() : '';
    const league = typeof req.query.league === 'string' ? req.query.league.trim() : '';

    if (!home || !away) {
      return res.status(400).json({ error: 'Missing home or away team name' });
    }

    const toOptNum = (raw: unknown): number | undefined => {
      if (typeof raw !== 'string' || !raw.trim()) return undefined;
      const n = Number(raw);
      return Number.isFinite(n) ? n : undefined;
    };

    try {
      const data = await fetchMatchContextIntel({
        fixtureId: fixtureId || `${home}-${away}`,
        slug,
        home,
        away,
        league,
        homeRank: toOptNum(req.query.homeRank),
        awayRank: toOptNum(req.query.awayRank),
        homePlayed: toOptNum(req.query.homePlayed),
        awayPlayed: toOptNum(req.query.awayPlayed),
        homeGf: toOptNum(req.query.homeGf),
        homeGa: toOptNum(req.query.homeGa),
        awayGf: toOptNum(req.query.awayGf),
        awayGa: toOptNum(req.query.awayGa),
      });
      return res.json(data);
    } catch (err) {
      console.error('Failed to fetch match context intel:', err);
      return res.status(502).json({ error: 'Unable to fetch match context intel' });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not built');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
    setTimeout(() => {
      fetchAllGlobalMatches().catch(() => {});
    }, 800);
  });
}

startServer();
