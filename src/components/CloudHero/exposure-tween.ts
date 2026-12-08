/** Animate renderer state directly; exposure frames do not require React commits. */
export function tweenCloudExposure(from: number, target: number, update: (value: number) => void) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  let frame = 0;
  const start = performance.now();
  let next = start;
  function finish() {
    cancelAnimationFrame(frame);
    update(target);
  }
  function tick(now: number) {
    const progress = Math.min(1, (now - start) / 300);
    if (now + 0.5 >= next || progress === 1) {
      next += Math.max(1, Math.floor((now + 0.5 - next) / (1000 / 30)) + 1) * (1000 / 30);
      update(progress === 1 ? target : from + (target - from) * (1 - (1 - progress) ** 3));
    }
    if (progress < 1) frame = requestAnimationFrame(tick);
  }
  const changed = () => {
    if (motion.matches || document.hidden) finish();
  };
  if (motion.matches || document.hidden || from === target) update(target);
  else frame = requestAnimationFrame(tick);
  motion.addEventListener('change', changed, { signal: controller.signal });
  document.addEventListener('visibilitychange', changed, { signal: controller.signal });
  return () => {
    controller.abort();
    cancelAnimationFrame(frame);
  };
}
