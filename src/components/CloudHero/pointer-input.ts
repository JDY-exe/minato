import { cloudMotionConfig } from './transport';

type PointerTransport = { input: (velocity: number, elapsed: number) => void };

/** Observe hover movement without intercepting links, focus, touch, or native gestures. */
export function observeCloudPointer(
  transport: PointerTransport,
  signal: AbortSignal,
  enabled: () => boolean,
) {
  let previous: { x: number; time: number; id: number } | undefined;
  const reset = () => {
    previous = undefined;
  };
  function move(event: PointerEvent) {
    if (
      !enabled() ||
      !event.isPrimary ||
      !['mouse', 'pen'].includes(event.pointerType) ||
      event.buttons
    ) {
      reset();
      return;
    }
    const now = event.timeStamp;
    if (previous && previous.id === event.pointerId) {
      const elapsed = (now - previous.time) / 1000;
      if (
        event.clientX !== previous.x &&
        elapsed > 0 &&
        elapsed < cloudMotionConfig.pointerSampleGapSeconds
      ) {
        transport.input((event.clientX - previous.x) / Math.max(1, innerWidth) / elapsed, elapsed);
      }
    }
    previous = { x: event.clientX, time: now, id: event.pointerId };
  }
  window.addEventListener('pointermove', move, { passive: true, signal });
  window.addEventListener('pointerdown', reset, { passive: true, signal });
  window.addEventListener('pointercancel', reset, { passive: true, signal });
  window.addEventListener(
    'pointerout',
    (event) => {
      if (!event.relatedTarget) reset();
    },
    { signal },
  );
  window.addEventListener('blur', reset, { signal });
  window.addEventListener('resize', reset, { signal });
  return reset;
}
