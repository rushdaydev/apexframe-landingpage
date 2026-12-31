import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { CharacterLabDrawer } from '@/components/universe/CharacterLabDrawer';
import { PreloaderOverlay } from '@/components/universe/PreloaderOverlay';
import { QuickDock } from '@/components/universe/QuickDock';
import { RoomViewport } from '@/components/universe/RoomViewport';
import { TopBarControls } from '@/components/universe/TopBarControls';
import { resolveHotspotAction } from '@/data/cozyCatalog';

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
import type {
  CharacterId,
  HotspotId,
  ModalId,
  RecolorSwatch,
  ThemeMood,
} from '@/types/universe.types';

export default function App() {
  const sceneApiRef = useRef<CozySceneApi | null>(null);
  const audioRef = useRef<CozyAudioEngine | null>(null);

  const [mood, setMood] = useState<ThemeMood>('day');
  const [soundEnabled, setSoundEnabled] = useState(false);

  const [sceneReady, setSceneReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0.05);
  const [loadLabel, setLoadLabel] = useState('Warming up cozy studio...');
  const [loadError, setLoadError] = useState<string | null>(null);

  const [hoverTooltip, setHoverTooltip] = useState<HoverTooltipState | null>(null);
  const [activeModal, setActiveModal] = useState<ModalId | null>(null);
  const [packsHighlight, setPacksHighlight] = useState<'vol1' | 'vol2'>('vol1');

  const [labOpen, setLabOpen] = useState(false);
  const [activeCharacter, setActiveCharacter] = useState<CharacterId>('raka');
  const [charClips, setCharClips] = useState<Record<CharacterId, string>>({
    raka: 'Idle',
    lila: 'Sit_Type',
  });
  const [charExpressions, setCharExpressions] = useState<
    Record<CharacterId, string>
  >({
    raka: 'Smile_Happy',
    lila: 'Smile_Happy',
  });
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
  }, []);

  const handleToggleMood = useCallback(() => {
    audioRef.current?.playChime('mood');
    setMood((prev) => (prev === 'day' ? 'night' : 'day'));
  }, []);

  const handleToggleSound = useCallback(() => {
    const next = audioRef.current?.toggle() ?? false;
    setSoundEnabled(next);
  }, []);

  const handleResetView = useCallback(() => {
    audioRef.current?.playChime('click');
    if (labOpen) {
      setLabOpen(false);
      setCharClips({ ...DEFAULT_CHARACTER_CLIPS });
      sceneApiRef.current?.exitCharacterLab();
      return;
    }
    sceneApiRef.current?.focusCamera('overview');
  }, [labOpen]);

  const handleOpenLabFor = useCallback((characterId: CharacterId) => {
    audioRef.current?.playChime('open');
    const { inactiveId, defaultClip } =
      resolveInactiveCharacterReset(characterId);
    setActiveModal(null);
    setActiveCharacter(characterId);
    setCharClips((prev) => ({ ...prev, [inactiveId]: defaultClip }));
    setLabOpen(true);
    sceneApiRef.current?.enterCharacterLab(characterId);
  }, []);

  const handleCloseLab = useCallback(() => {
    audioRef.current?.playChime('click');
    setLabOpen(false);
    setCharClips({ ...DEFAULT_CHARACTER_CLIPS });
    sceneApiRef.current?.exitCharacterLab();
  }, []);

  const handleToggleLab = useCallback(() => {
    if (labOpen) {
      handleCloseLab();
    } else {
      handleOpenLabFor(activeCharacter);
    }
  }, [activeCharacter, handleCloseLab, handleOpenLabFor, labOpen]);

  const handleOpenModal = useCallback(
    (modal: ModalId, section?: 'vol1' | 'vol2') => {
      audioRef.current?.playChime('open');
      if (labOpen) {
        setLabOpen(false);
        setCharClips({ ...DEFAULT_CHARACTER_CLIPS });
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
        if (hotspotId === 'Prop_PetCorner') {
          sceneApiRef.current?.focusCamera('pets');
        }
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

  const handleSelectLabCharacter = useCallback((characterId: CharacterId) => {
    audioRef.current?.playChime('click');
    const { inactiveId, defaultClip } =
      resolveInactiveCharacterReset(characterId);
    setActiveCharacter(characterId);
    setCharClips((prev) => ({ ...prev, [inactiveId]: defaultClip }));
    sceneApiRef.current?.enterCharacterLab(characterId);
  }, []);

  const handleSelectClip = useCallback(
    (clipName: string) => {
      audioRef.current?.playChime('click');
      setCharClips((prev) => ({ ...prev, [activeCharacter]: clipName }));
      sceneApiRef.current?.playCharacterClip(activeCharacter, clipName);
    },
    [activeCharacter]
  );

  const handleSelectExpression = useCallback(
    (expressionName: string) => {
      audioRef.current?.playChime('click');
      setCharExpressions((prev) => ({
        ...prev,
        [activeCharacter]: expressionName,
      }));
      sceneApiRef.current?.setCharacterExpression(
        activeCharacter,
        expressionName
      );
    },
    [activeCharacter]
  );

  const handleSelectSwatch = useCallback(
    (swatch: RecolorSwatch | null) => {
      audioRef.current?.playChime('click');
      setCharSwatches((prev) => ({
        ...prev,
        [activeCharacter]: swatch?.id ?? null,
      }));
      sceneApiRef.current?.recolorCharacterOutfit(activeCharacter, swatch);
    },
    [activeCharacter]
  );

  return (
    <main className="relative h-full w-full overflow-hidden">
      <RoomViewport
        hoverTooltip={hoverTooltip}
        onSceneReadyApi={handleSceneReadyApi}
        onProgress={(p, label) => {
          setLoadProgress(p);
          setLoadLabel(label);
        }}
        onHoverChange={handleHoverChange}
        onHoverTargetEnter={handleHoverTargetEnter}
        onHotspotClick={handleHotspotClick}
        onReady={() => setSceneReady(true)}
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

      <CharacterLabDrawer
        open={labOpen}
        activeCharacter={activeCharacter}
        activeClip={charClips[activeCharacter]}
        activeExpression={charExpressions[activeCharacter]}
        activeSwatchId={charSwatches[activeCharacter]}
        onClose={handleCloseLab}
        onSelectCharacter={handleSelectLabCharacter}
        onSelectClip={handleSelectClip}
        onSelectExpression={handleSelectExpression}
        onSelectSwatch={handleSelectSwatch}
      />

      <Suspense fallback={null}>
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
          onOpenLab={() => handleOpenLabFor('raka')}
        />

        <StudioModal
          open={activeModal === 'studio'}
          onOpenChange={(open) => setActiveModal(open ? 'studio' : null)}
        />
      </Suspense>

      <PreloaderOverlay
        visible={!sceneReady}
        progress={loadProgress}
        statusLabel={loadLabel}
        errorMessage={loadError}
      />
    </main>
  );
}
