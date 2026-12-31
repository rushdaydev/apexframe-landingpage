import { useEffect, useRef } from 'react';
import {
  mountCozyRoomScene,
  type CozySceneApi,
  type HoverTooltipState,
} from '@/lib/cozyScene';
import type { HotspotId, HoverTargetId } from '@/types/universe.types';

type RoomViewportProps = {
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
    const container = containerRef.current;
    if (!container) return;

    const api = mountCozyRoomScene(container, {
      onProgress: (p, label) => callbacksRef.current.onProgress(p, label),
      onHoverChange: (hover) => callbacksRef.current.onHoverChange(hover),
      onHoverTargetEnter: (id) => callbacksRef.current.onHoverTargetEnter?.(id),
      onHotspotClick: (id) => callbacksRef.current.onHotspotClick(id),
      onReady: () => callbacksRef.current.onReady(),
      onError: (msg) => callbacksRef.current.onError(msg),
    });

    onSceneReadyApi(api);

    return () => {
      onSceneReadyApi(null);
      api.dispose();
    };
  }, [onSceneReadyApi]);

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
