/** Cloud motion tuning. Times are seconds; playback speeds are media seconds per second. */
export const cloudMotionConfig = {
  // Speed at one viewport/second of horizontal pointer movement.
  pointerGain: 40,
  // Above 1 makes fast flicks disproportionately stronger than slow movements.
  pointerAccelerationExponent: 1.35,
  // Maximum forward/backward playback speed; keep at least as large as idleSpeed.
  maxSpeed: 40,
  idleSpeed: 1,
  // Short input response keeps motion attached to the gesture, rather than lagging behind it.
  inputResponseSeconds: 0.035,
  // Momentum loses ~63% of its excess speed per interval; larger values coast longer.
  momentumDecaySeconds: 0.65,
  // Ignore tiny requested speeds when choosing idle's forward/backward direction.
  directionThreshold: 0.25,
  // Media seconds/second²: lower values brake earlier near an endpoint.
  endpointDeceleration: 8,
  // Discard pointer samples separated by a longer gap (entry/resume protection).
  pointerSampleGapSeconds: 0.25,
} as const;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const blend = (seconds: number, duration: number) => -Math.expm1(-seconds / duration);

/** Pure signed timeline. Gestures set momentum immediately; only friction acts after release. */
export function createCloudTransport(end: number, fps: number) {
  const config = cloudMotionConfig;
  let time = 0,
    speed = 0,
    idleDirection = 1;
  const tolerance = 0.5 / fps;

  function outward(value: number) {
    return (time <= tolerance && value < 0) || (time >= end - tolerance && value > 0);
  }

  return {
    get time() {
      return time;
    },
    get speed() {
      return speed;
    },
    input(horizontalVelocity: number, elapsed: number) {
      const accelerated =
        Math.sign(horizontalVelocity) *
        Math.abs(horizontalVelocity) ** config.pointerAccelerationExponent *
        config.pointerGain;
      const request = clamp(accelerated, -config.maxSpeed, config.maxSpeed);
      if (outward(request)) return;
      if (Math.abs(request) > config.directionThreshold) idleDirection = Math.sign(request);
      // Apply input here, not as a future target: a released flick must never keep accelerating.
      speed += (request - speed) * blend(Math.max(0, elapsed), config.inputResponseSeconds);
    },
    pause() {
      speed = 0;
    },
    advance(elapsed: number) {
      // Substeps keep endpoint braking and direction changes independent of frame cadence.
      let remaining = Math.min(Math.max(elapsed, 0), 0.1);
      while (remaining > 1e-8) {
        const dt = Math.min(remaining, 1 / 240);
        remaining -= dt;
        const idleSpeed = idleDirection * config.idleSpeed;
        // Integrate exponential friction analytically so time and decay agree at any frame rate.
        const decay = Math.exp(-dt / config.momentumDecaySeconds);
        const nextSpeed = idleSpeed + (speed - idleSpeed) * decay;
        const displacement =
          idleSpeed * dt + (speed - idleSpeed) * config.momentumDecaySeconds * (1 - decay);
        const distance = nextSpeed < 0 ? time : end - time;
        const limit = Math.min(
          config.maxSpeed,
          Math.sqrt(2 * config.endpointDeceleration * Math.max(0, distance)),
        );
        speed = clamp(nextSpeed, -limit, limit);
        const step = Math.abs(nextSpeed) > limit ? speed * dt : displacement;
        time = clamp(time + step, 0, end);
        if ((speed < 0 && time <= tolerance) || (speed > 0 && time >= end - tolerance)) {
          time = speed < 0 ? 0 : end;
          idleDirection = speed < 0 ? 1 : -1;
          speed = 0;
        }
      }
      return time;
    },
  };
}
