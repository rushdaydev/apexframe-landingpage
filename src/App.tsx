import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  EntryScreen,
  type EntryPhase,
} from '@/components/universe/EntryScreen';
import { QuickDock } from '@/components/universe/QuickDock';
import { RoomViewport } from '@/components/universe/RoomViewport';
import { TopBarControls } from '@/components/universe/TopBarControls';
import { resolveHotspotAction } from '@/data/cozyCatalog';

const CharacterLabDrawer = lazy(() =>
  import('@/components/universe/CharacterLabDrawer').then((m) => ({
    default: m.CharacterLabDrawer,
  }))
);

const CastAndRigModal = lazy(() =>
  import('@/components/universe/CastAndRigModal').then((m) => ({
    default: m.CastAndRigModal,
  }))
);
const FreeRakaModal = lazy(() =>
  import('@/components/universe/FreeRakaModal').then((m) => ({
    default: m.FreeRakaModal,
  }))
);
const PacksModal = lazy(() =>
  import('@/components/universe/PacksModal').then((m) => ({
    default: m.PacksModal,
  }))
);
const StudioModal = lazy(() =>
  import('@/components/universe/StudioModal').then((m) => ({
    default: m.StudioModal,
  }))
);
import {
  DEFAULT_CHARACTER_CLIPS,
  resolveInactiveCharacterReset,
} from '@/lib/characterController';
import { CozyAudioEngine } from '@/lib/cozyAudio';
import type { CozySceneApi, HoverTooltipState } from '@/lib/cozyScene';
import { DEFAULT_PET_CLIPS, isPetSubject } from '@/lib/petController';
import type {
  CharacterId,
  HotspotId,
  LabSubjectId,
  ModalId,
  PairedInteractionId,
  RecolorSwatch,
  ThemeMood,
} from '@/types/universe.types';

const INITIAL_SUBJECT_CLIPS: Record<Exclude<LabSubjectId, 'paired'>, string> = {
  ...DEFAULT_CHARACTER_CLIPS,
  ...DEFAULT_PET_CLIPS,
};

const INITIAL_SUBJECT_EXPRESSIONS: Record<
  Exclude<LabSubjectId, 'paired'>,
  string
> = {
  raka: 'Smile_Happy',
  lila: 'Smile_Happy',
  milo: 'Happy',
  cuking: 'Neutral',
};

export default function App() {
  const sceneApiRef = useRef<CozySceneApi | null>(null);
  const audioRef = useRef<CozyAudioEngine | null>(null);

  const [mood, setMood] = useState<ThemeMood>('day');
  const [soundEnabled, setSoundEnabled] = useState(false);

  const [entryPhase, setEntryPhase] = useState<EntryPhase>('idle');
  const [shouldHydrate3D, setShouldHydrate3D] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0.05);
  const [loadLabel, setLoadLabel] = useState('Opening studio room...');
  const [loadError, setLoadError] = useState<string | null>(null);

  const latestMoodRef = useRef<ThemeMood>('day');
  latestMoodRef.current = mood;
  const pendingLabSubjectRef = useRef<LabSubjectId | null>(null);

  const handleEnterStudio = useCallback((withSound: boolean) => {
    setEntryPhase('loading');
    setShouldHydrate3D(true);
    if (withSound && audioRef.current) {
      const next = audioRef.current.toggle();
      setSoundEnabled(next);
      audioRef.current.playChime('open');
    }
  }, []);

  const handleRevealDiorama = useCallback(() => {
    sceneApiRef.current?.playDioramaReveal();
  }, []);

  const handleRevealComplete = useCallback(() => {
    sceneApiRef.current?.playDioramaReveal();
    setEntryPhase('done');
  }, []);

  const [hoverTooltip, setHoverTooltip] = useState<HoverTooltipState | null>(null);
  const [activeModal, setActiveModal] = useState<ModalId | null>(null);
  const [packsHighlight, setPacksHighlight] = useState<'vol1' | 'vol2'>('vol1');

  const [labOpen, setLabOpen] = useState(false);
  const [labMounted, setLabMounted] = useState(false);
  const [activeSubject, setActiveSubject] = useState<LabSubjectId>('raka');
  const [activePair, setActivePair] = useState<PairedInteractionId>('pet-head');
  const [subjectClips, setSubjectClips] = useState<
    Record<Exclude<LabSubjectId, 'paired'>, string>
  >(INITIAL_SUBJECT_CLIPS);
  const [subjectExpressions, setSubjectExpressions] = useState<
    Record<Exclude<LabSubjectId, 'paired'>, string>
  >(INITIAL_SUBJECT_EXPRESSIONS);
  const [charSwatches, setCharSwatches] = useState<
    Record<CharacterId, string | null>
  >({
    raka: null,
    lila: null,
  });

  useEffect(() => {
    const engine = new CozyAudioEngine();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (mood === 'night') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    sceneApiRef.current?.setMood(mood);
    audioRef.current?.setMood(mood);
  }, [mood]);

  const handleSceneReadyApi = useCallback((api: CozySceneApi | null) => {
    sceneApiRef.current = api;
    if (api && latestMoodRef.current === 'night') {
      api.setMood('night');
    }
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
    setEntryPhase((prev) => (prev === 'done' ? 'done' : 'revealing'));
    if (pendingLabSubjectRef.current) {
      const subject = pendingLabSubjectRef.current;
      pendingLabSubjectRef.current = null;
      sceneApiRef.current?.enterCharacterLab(subject);
    }
  }, []);

  const handleToggleMood = useCallback(() => {
    setShouldHydrate3D(true);
    audioRef.current?.playChime('mood');
    setMood((prev) => (prev === 'day' ? 'night' : 'day'));
  }, []);

  const handleToggleSound = useCallback(() => {
    const next = audioRef.current?.toggle() ?? false;
    setSoundEnabled(next);
  }, []);

  const handleResetView = useCallback(() => {
    setShouldHydrate3D(true);
    audioRef.current?.playChime('click');
    if (labOpen) {
      pendingLabSubjectRef.current = null;
      setLabOpen(false);
      setSubjectClips({ ...INITIAL_SUBJECT_CLIPS });
      sceneApiRef.current?.exitCharacterLab();
      return;
    }
    sceneApiRef.current?.focusCamera('overview');
  }, [labOpen]);

  const resetInactiveForSubject = useCallback((subjectId: LabSubjectId) => {
    if (subjectId === 'paired') {
      setSubjectClips({ ...INITIAL_SUBJECT_CLIPS });
      return;
    }
    if (isPetSubject(subjectId)) {
      const inactivePet = subjectId === 'milo' ? 'cuking' : 'milo';
      setSubjectClips((prev) => ({
        ...prev,
        ...DEFAULT_CHARACTER_CLIPS,
        [inactivePet]: DEFAULT_PET_CLIPS[inactivePet],
      }));
      return;
    }
    const { inactiveId, defaultClip } =
      resolveInactiveCharacterReset(subjectId);
    setSubjectClips((prev) => ({
      ...prev,
      ...DEFAULT_PET_CLIPS,
      [inactiveId]: defaultClip,
    }));
  }, []);

  const handleOpenLabFor = useCallback(
    (subjectId: LabSubjectId) => {
      setShouldHydrate3D(true);
      audioRef.current?.playChime('open');
      resetInactiveForSubject(subjectId);
      setActiveModal(null);
      setActiveSubject(subjectId);
      setLabMounted(true);
      setLabOpen(true);
      if (sceneReady && sceneApiRef.current) {
        sceneApiRef.current.enterCharacterLab(subjectId);
      } else {
        pendingLabSubjectRef.current = subjectId;
      }
    },
    [resetInactiveForSubject, sceneReady]
  );

  const handleCloseLab = useCallback(() => {
    audioRef.current?.playChime('click');
    pendingLabSubjectRef.current = null;
    setLabOpen(false);
    setSubjectClips({ ...INITIAL_SUBJECT_CLIPS });
    sceneApiRef.current?.exitCharacterLab();
  }, []);

  const handleToggleLab = useCallback(() => {
    if (labOpen) {
      handleCloseLab();
    } else {
      handleOpenLabFor(activeSubject);
    }
  }, [activeSubject, handleCloseLab, handleOpenLabFor, labOpen]);

  const handleOpenModal = useCallback(
    (modal: ModalId, section?: 'vol1' | 'vol2') => {
      audioRef.current?.playChime('open');
      if (labOpen) {
        setLabOpen(false);
        setSubjectClips({ ...INITIAL_SUBJECT_CLIPS });
        sceneApiRef.current?.exitCharacterLab();
      }
      if (modal === 'packs') {
        setPacksHighlight(section ?? 'vol1');
      }
      setActiveModal(modal);
    },
    [labOpen]
  );

  const handleHoverChange = useCallback((next: HoverTooltipState | null) => {
    setHoverTooltip(next);
  }, []);

  const handleHoverTargetEnter = useCallback(() => {
    audioRef.current?.playHover();
  }, []);

  const handleHotspotClick = useCallback(
    (hotspotId: HotspotId) => {
      const action = resolveHotspotAction(hotspotId);
      if (action.kind === 'modal') {
        handleOpenModal(action.modal, action.section);
        return;
      }
      if (action.kind === 'character') {
        handleOpenLabFor(action.characterId);
        return;
      }
      if (action.kind === 'toggle-mood') {
        handleToggleMood();
        return;
      }
      if (action.kind === 'coffee-steam') {
        audioRef.current?.playChime('steam');
        sceneApiRef.current?.triggerCoffeeSteamBurst();
      }
    },
    [handleOpenLabFor, handleOpenModal, handleToggleMood]
  );

  const handleSelectLabSubject = useCallback(
    (subjectId: LabSubjectId) => {
      audioRef.current?.playChime('click');
      resetInactiveForSubject(subjectId);
      setActiveSubject(subjectId);
      if (subjectId === 'paired') {
        sceneApiRef.current?.playPairedInteraction(activePair);
        return;
      }
      sceneApiRef.current?.enterCharacterLab(subjectId);
    },
    [activePair, resetInactiveForSubject]
  );

  const handleSelectPair = useCallback((pairId: PairedInteractionId) => {
    audioRef.current?.playChime('click');
    setActivePair(pairId);
    sceneApiRef.current?.playPairedInteraction(pairId);
  }, []);

  const handleSelectClip = useCallback(
    (clipName: string) => {
      if (activeSubject === 'paired') return;
      audioRef.current?.playChime('click');
      setSubjectClips((prev) => ({ ...prev, [activeSubject]: clipName }));
      sceneApiRef.current?.playCharacterClip(activeSubject, clipName);
    },
    [activeSubject]
  );

  const handleSelectExpression = useCallback(
    (expressionName: string) => {
      if (activeSubject === 'paired') return;
      audioRef.current?.playChime('click');
      setSubjectExpressions((prev) => ({
        ...prev,
        [activeSubject]: expressionName,
      }));
      sceneApiRef.current?.setCharacterExpression(
        activeSubject,
        expressionName
      );
    },
    [activeSubject]
  );

  const handleSelectSwatch = useCallback(
    (swatch: RecolorSwatch | null) => {
      if (activeSubject === 'paired' || isPetSubject(activeSubject)) return;
      audioRef.current?.playChime('click');
      setCharSwatches((prev) => ({
        ...prev,
        [activeSubject]: swatch?.id ?? null,
      }));
      sceneApiRef.current?.recolorCharacterOutfit(activeSubject, swatch);
    },
    [activeSubject]
  );

  const activeSwatchId =
    activeSubject === 'paired' || isPetSubject(activeSubject)
      ? null
      : charSwatches[activeSubject];

  return (
    <main className="relative h-full w-full overflow-hidden">
      <RoomViewport
        shouldHydrate3D={shouldHydrate3D}
        hoverTooltip={hoverTooltip}
        onSceneReadyApi={handleSceneReadyApi}
        onProgress={(p, label) => {
          setLoadProgress(p);
          setLoadLabel(label);
        }}
        onHoverChange={handleHoverChange}
        onHoverTargetEnter={handleHoverTargetEnter}
        onHotspotClick={handleHotspotClick}
        onReady={handleSceneReady}
        onError={(msg) => setLoadError(msg)}
      />

      <TopBarControls
        mood={mood}
        soundEnabled={soundEnabled}
        onToggleMood={handleToggleMood}
        onToggleSound={handleToggleSound}
        onResetView={handleResetView}
      />

      <QuickDock
        labOpen={labOpen}
        activeModal={activeModal}
        onOpenModal={(m) => handleOpenModal(m)}
        onToggleLab={handleToggleLab}
      />

      <Suspense fallback={null}>
        {labMounted ? (
          <CharacterLabDrawer
            open={labOpen}
            activeCharacter={activeSubject}
            activePair={activePair}
            activeClip={
              activeSubject === 'paired'
                ? 'Pet_Head'
                : subjectClips[activeSubject]
            }
            activeExpression={
              activeSubject === 'paired'
                ? 'Smile_Happy'
                : subjectExpressions[activeSubject]
            }
            activeSwatchId={activeSwatchId}
            onClose={handleCloseLab}
            onSelectCharacter={handleSelectLabSubject}
            onSelectPair={handleSelectPair}
            onSelectClip={handleSelectClip}
            onSelectExpression={handleSelectExpression}
            onSelectSwatch={handleSelectSwatch}
          />
        ) : null}

        <PacksModal
          open={activeModal === 'packs'}
          highlightVolume={packsHighlight}
          onOpenChange={(open) => setActiveModal(open ? 'packs' : null)}
        />

        <CastAndRigModal
          open={activeModal === 'cast'}
          onOpenChange={(open) => setActiveModal(open ? 'cast' : null)}
        />

        <FreeRakaModal
          open={activeModal === 'free-raka'}
          onOpenChange={(open) => setActiveModal(open ? 'free-raka' : null)}
          onOpenLab={handleOpenLabFor}
        />

        <StudioModal
          open={activeModal === 'studio'}
          onOpenChange={(open) => setActiveModal(open ? 'studio' : null)}
        />
      </Suspense>

      <EntryScreen
        phase={entryPhase}
        progress={loadProgress}
        statusLabel={loadLabel}
        errorMessage={loadError}
        onEnter={handleEnterStudio}
        onRevealDiorama={handleRevealDiorama}
        onRevealComplete={handleRevealComplete}
      />
    </main>
  );
}
