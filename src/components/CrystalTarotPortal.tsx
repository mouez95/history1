import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { MatchContextIntel, ParsedMatch, TeamStanding } from '../types/football';
import {
  cosmicAudio,
  playTunisianStoryNarration,
  prefetchTunisianSpeech,
} from '../utils/cosmicAudio';
import { pickRandomSevenCardIndices } from '../utils/tarotDeck27';
import {
  allocatePortalSessionSeed,
  buildSevenTarotReadings,
  fetchMatchContextIntel,
  type TarotCardReading,
} from '../utils/tarotOracle';
import type { PortalRitualStage } from '../utils/threeTarotStage';
import { SpaceBlackHoleCanvas } from './SpaceBlackHoleCanvas';

interface CrystalTarotPortalProps {
  match: ParsedMatch;
  homeStanding?: TeamStanding;
  awayStanding?: TeamStanding;
  onClose: () => void;
}

const INTRO_MS = 1800;
const EMERGE_27_MS = 5500;
const SHUFFLE_5S_MS = 5000;
const DRAW_INTERVAL_MS = 2000;
const VANISH_20_MS = 1350;
const CLOSE_MS = 1900;

export function CrystalTarotPortal({
  match,
  homeStanding,
  awayStanding,
  onClose,
}: CrystalTarotPortalProps) {
  const [ritualStage, setRitualStage] = useState<PortalRitualStage>('intro');
  const [drawnIndices] = useState<number[]>(() => pickRandomSevenCardIndices(7));
  const [portalSessionSeed] = useState<number>(() =>
    allocatePortalSessionSeed(match.fixture_id)
  );
  const [openedAtMs] = useState<number>(() => Date.now());
  const [drawnCount, setDrawnCount] = useState(0);
  const [matchContext, setMatchContext] = useState<MatchContextIntel | undefined>(undefined);
  const [activeIndex, setActiveIndex] = useState(0);
  const [storyDone, setStoryDone] = useState(false);
  const [dissolvePulse, setDissolvePulse] = useState(0);
  const [closingFadeActive, setClosingFadeActive] = useState(false);
  const [narrationNonce, setNarrationNonce] = useState(0);

  const verdictChimePlayedRef = useRef<number | null>(null);
  const ritualTimersRef = useRef<number[]>([]);
  const ritualCancelledRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const cards: TarotCardReading[] = useMemo(
    () =>
      buildSevenTarotReadings(
        match,
        homeStanding,
        awayStanding,
        drawnIndices,
        matchContext,
        portalSessionSeed,
        openedAtMs
      ),
    [match, homeStanding, awayStanding, drawnIndices, matchContext, portalSessionSeed, openedAtMs]
  );

  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  const activeCard = cards[activeIndex] ?? cards[0];

  const getVoiceMetrics = useCallback(
    (nowMs: number) => cosmicAudio.getVoiceMetrics(nowMs),
    []
  );

  // Fetch verified club budgets, issues, and injuries immediately on portal launch
  useEffect(() => {
    let alive = true;
    void fetchMatchContextIntel(match, homeStanding, awayStanding).then((intel) => {
      if (alive && intel) {
        setMatchContext(intel);
      }
    });
    return () => {
      alive = false;
    };
  }, [match, homeStanding, awayStanding]);

  // Escape key exits cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Pre-ritual master sequence: Intro -> 27-Card Emergence -> 5s Face-Down Shuffle -> 2s x 7 Random Draw -> 20-Card Vanish -> Narration
  useEffect(() => {
    cosmicAudio.setMuted(false);
    cosmicAudio.unlock();
    cosmicAudio.playPortalIntroIgnition();
    cosmicAudio.playPortalExpansion();

    ritualCancelledRef.current = false;
    const timers: number[] = [];
    ritualTimersRef.current = timers;

    // 1. After Intro (1.8s): Open Portal Eye & unveil all 27 illustrated Tarot cards in 3D space
    timers.push(
      window.setTimeout(() => {
        if (ritualCancelledRef.current) return;
        cosmicAudio.playCardsEmergeChoir();
        cosmicAudio.startAmbientDrone();
        setRitualStage('emerge_27');
      }, INTRO_MS)
    );

    // 2. After 27-Card Showcase (+5.5s = 7.3s): Flip all 27 cards face-down & shuffle in space for exact 5 seconds
    const shuffleStartMs = INTRO_MS + EMERGE_27_MS;
    timers.push(
      window.setTimeout(() => {
        if (ritualCancelledRef.current) return;
        cosmicAudio.playBlackHoleGateOpen();
        cosmicAudio.startDeckShuffleLoop();
        setRitualStage('shuffle_5s');

        const firstCard = cardsRef.current[0];
        if (firstCard) {
          void prefetchTunisianSpeech(firstCard.speechBeatsAr);
        }
      }, shuffleStartMs)
    );

    // 3. After 5s Shuffle (+5.0s = 12.3s): Stop shuffle wind & draw 1 random card every 2 seconds up to 7 side-by-side
    const drawStartMs = shuffleStartMs + SHUFFLE_5S_MS;
    timers.push(
      window.setTimeout(() => {
        if (ritualCancelledRef.current) return;
        cosmicAudio.stopDeckShuffleLoop();
        setRitualStage('draw_7');
        setDrawnCount(1);
        cosmicAudio.playCardDrawWind(0);
      }, drawStartMs)
    );

    for (let slot = 1; slot < 7; slot++) {
      timers.push(
        window.setTimeout(() => {
          if (ritualCancelledRef.current) return;
          setDrawnCount(slot + 1);
          cosmicAudio.playCardDrawWind(slot);
          if (slot === 2) {
            const secondCard = cardsRef.current[1];
            if (secondCard) {
              void prefetchTunisianSpeech(secondCard.speechBeatsAr);
            }
          }
        }, drawStartMs + slot * DRAW_INTERVAL_MS)
      );
    }

    // 4. Right after 7th card docks side-by-side (+14.0s from drawStart): Remaining 20 vanish into thin air!
    const vanishStartMs = drawStartMs + 7 * DRAW_INTERVAL_MS;
    timers.push(
      window.setTimeout(() => {
        if (ritualCancelledRef.current) return;
        cosmicAudio.playRemainingCardsVanish();
        setDissolvePulse((p) => p + 1);
        setRitualStage('vanish_20');
      }, vanishStartMs)
    );

    // 5. Begin Developer's continuous Tunisian Darja narrative across all 7 drawn cards (+ optional 8th Silver card)
    const narrateStartMs = vanishStartMs + VANISH_20_MS;
    timers.push(
      window.setTimeout(() => {
        if (ritualCancelledRef.current) return;
        setActiveIndex(0);
        setRitualStage('narrate_7');
      }, narrateStartMs)
    );

    return () => {
      ritualCancelledRef.current = true;
      timers.forEach((id) => window.clearTimeout(id));
      ritualTimersRef.current = [];
      cosmicAudio.stopDeckShuffleLoop();
    };
  }, []);

  const handleDoubleClickCardSlot = useCallback((slotIndex: number) => {
    cosmicAudio.unlock();
    ritualCancelledRef.current = true;
    ritualTimersRef.current.forEach((id) => window.clearTimeout(id));
    ritualTimersRef.current = [];
    cosmicAudio.stopDeckShuffleLoop();
    cosmicAudio.stopVoice();
    cosmicAudio.startAmbientDrone();

    const maxSlot = Math.max(0, cardsRef.current.length - 1);
    const clampedSlot = Math.max(0, Math.min(maxSlot, slotIndex));
    setDrawnCount(7);
    setStoryDone(false);
    setClosingFadeActive(false);
    setDissolvePulse((p) => p + 1);
    setRitualStage('narrate_7');
    setActiveIndex(clampedSlot);
    setNarrationNonce((n) => n + 1);
  }, []);

  // Cleanup all audio on unmount
  useEffect(() => {
    return () => {
      cosmicAudio.stopDeckShuffleLoop();
      cosmicAudio.stopVoice();
      cosmicAudio.stopAmbientDrone();
    };
  }, []);

  // Prefetch next narrated card smoothly ahead of transition
  useEffect(() => {
    if (ritualStage !== 'narrate_7') return;
    const nextCard = cards[activeIndex + 1];
    if (nextCard) {
      void prefetchTunisianSpeech(nextCard.speechBeatsAr);
    }
  }, [ritualStage, activeIndex, cards]);

  // Continuous non-stop Tunisian Darja narration for each of the 7 selected cards (+ 8th Silver card)
  useEffect(() => {
    if (ritualStage !== 'narrate_7') return;
    const cardSnapshot = cardsRef.current[activeIndex] ?? cardsRef.current[0];
    if (!cardSnapshot) return;

    setStoryDone(false);
    cosmicAudio.playCardReveal();
    if (cardSnapshot.isVerdictCard && verdictChimePlayedRef.current !== activeIndex) {
      verdictChimePlayedRef.current = activeIndex;
      cosmicAudio.playVerdictChime(
        Boolean(cardSnapshot.isStrongVerdict || cardSnapshot.isSurpriseCard)
      );
    }

    const cancelNarration = playTunisianStoryNarration(
      cardSnapshot.speechBeatsAr,
      false,
      () => {
        setStoryDone(true);
      }
    );

    return () => {
      cancelNarration();
    };
  }, [ritualStage, activeIndex, narrationNonce]);

  // Strict completion gate — stay focused on the active card until BOTH storyDone AND voice playback finish
  useEffect(() => {
    if (ritualStage !== 'narrate_7' || !storyDone) return;

    let timer = 0;
    let cancelled = false;
    const dwellMs = activeCard.isVerdictCard ? 260 : 180;

    const checkAndAdvance = () => {
      if (cancelled) return;
      if (cosmicAudio.isVoiceActive()) {
        timer = window.setTimeout(checkAndAdvance, 160);
        return;
      }
      timer = window.setTimeout(() => {
        if (cancelled || cosmicAudio.isVoiceActive()) return;
        if (activeIndex < cardsRef.current.length - 1) {
          setDissolvePulse((p) => p + 1);
          setActiveIndex((idx) => idx + 1);
        } else {
          setRitualStage('closing');
        }
      }, dwellMs);
    };

    checkAndAdvance();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [ritualStage, storyDone, activeIndex, activeCard.isVerdictCard]);

  // Closing sequence: smoothly close Portal Eye & return to selected match
  useEffect(() => {
    if (ritualStage !== 'closing') return;

    cosmicAudio.stopVoice();
    cosmicAudio.stopDeckShuffleLoop();
    cosmicAudio.stopAmbientDrone();
    cosmicAudio.playPortalClosing();

    const fadeTimer = window.setTimeout(() => {
      setClosingFadeActive(true);
    }, Math.max(0, CLOSE_MS - 750));

    const closeTimer = window.setTimeout(() => {
      onCloseRef.current();
    }, CLOSE_MS);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(closeTimer);
    };
  }, [ritualStage]);

  return (
    <div
      onClick={() => cosmicAudio.unlock()}
      className="fixed inset-0 z-[60] bg-[#020308] overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Cosmic Portal"
    >
      {/* Pure Unobstructed Fullscreen 3D WebGL Cosmic Portal & 27-Card Tarot Stage (ZERO HUD bars, ZERO text) */}
      <div className="fixed inset-0 pointer-events-auto">
        <SpaceBlackHoleCanvas
          ritualStage={ritualStage}
          drawnIndices={drawnIndices}
          drawnCount={drawnCount}
          activeNarrateSlot={activeIndex}
          accentHex={activeCard.accentHex}
          dissolvePulse={dissolvePulse}
          getVoiceMetrics={getVoiceMetrics}
          onDoubleClickCardSlot={handleDoubleClickCardSlot}
        />
      </div>

      {/* ONLY the discrete Exit icon — zero obstructing bars */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Exit"
        className="fixed top-5 end-5 z-30 w-10 h-10 rounded-full bg-slate-950/75 hover:bg-slate-900 border border-slate-400/30 text-slate-100 flex items-center justify-center shadow-lg transition-transform hover:scale-105 cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Smooth Eye-of-the-Portal Closing Veil */}
      {ritualStage === 'closing' && (
        <div
          aria-hidden="true"
          className={`fixed inset-0 z-20 pointer-events-none bg-[#020308] transition-opacity duration-700 ${
            closingFadeActive ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
