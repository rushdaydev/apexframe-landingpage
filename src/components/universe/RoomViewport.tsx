import { useEffect, useRef } from 'react';
import type { CozySceneApi, HoverTooltipState } from '@/lib/cozyScene';
import type { HotspotId, HoverTargetId } from '@/types/universe.types';

type RoomViewportProps = {
  shouldHydrate3D: boolean;
  hoverTooltip: HoverTooltipState | null;
  onSceneReadyApi: (api: CozySceneApi | null) => void;
  onProgress: (progress01: number, label: string) => void;
  onHoverChange: (hover: HoverTooltipState | null) => void;
  onHoverTargetEnter?: (targetId: HoverTargetId) => void;
  onHotspotClick: (hotspotId: HotspotId) => void;
  onReady: () => void;
  onError: (message: string) => void;
};

export function RoomViewport({
  shouldHydrate3D,
  hoverTooltip,
  onSceneReadyApi,
  onProgress,
  onHoverChange,
  onHoverTargetEnter,
  onHotspotClick,
  onReady,
  onError,
}: RoomViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const callbacksRef = useRef({
    onProgress,
    onHoverChange,
    onHoverTargetEnter,
    onHotspotClick,
    onReady,
    onError,
  });
  callbacksRef.current = {
    onProgress,
    onHoverChange,
    onHoverTargetEnter,
    onHotspotClick,
    onReady,
    onError,
  };

  useEffect(() => {
    if (!shouldHydrate3D) return;
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let mountedApi: CozySceneApi | null = null;

    void import('@/lib/cozyScene')
      .then(({ mountCozyRoomScene }) => {
        if (cancelled) return;
        const api = mountCozyRoomScene(container, {
          skipIntroSweep: true,
          deferDioramaReveal: true,
          onProgress: (p, label) => callbacksRef.current.onProgress(p, label),
          onHoverChange: (hover) => callbacksRef.current.onHoverChange(hover),
          onHoverTargetEnter: (id) =>
            callbacksRef.current.onHoverTargetEnter?.(id),
          onHotspotClick: (id) => callbacksRef.current.onHotspotClick(id),
          onReady: () => callbacksRef.current.onReady(),
          onError: (msg) => callbacksRef.current.onError(msg),
        });
        mountedApi = api;
        onSceneReadyApi(api);
      })
      .catch((err) => {
        if (cancelled) return;
        callbacksRef.current.onError(
          err instanceof Error ? err.message : 'Failed to load 3D engine'
        );
      });

    return () => {
      cancelled = true;
      onSceneReadyApi(null);
      mountedApi?.dispose();
    };
  }, [shouldHydrate3D, onSceneReadyApi]);

  return (
    <div className="relative h-full w-full cozy-stage-bg overflow-hidden">
      <div ref={containerRef} className="h-full w-full" />

      {hoverTooltip ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-full rounded-xl cozy-hud-pill px-3 py-1.5 text-xs font-extrabold text-foreground whitespace-nowrap"
          style={{
            left: `${hoverTooltip.x}px`,
            top: `${Math.max(56, hoverTooltip.y - 14)}px`,
          }}
        >
          {hoverTooltip.label}
        </div>
      ) : null}
    </div>
  );
}
