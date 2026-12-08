import { useCloudHero } from './use-cloud-hero';

export function CloudHero({ exposureScale = 1 }: { exposureScale?: number }) {
  const { section, canvas, stage, posterElement, state, animatedExposure, ink, poster } =
    useCloudHero(exposureScale);
  return (
    <section
      ref={section}
      className="cloud-hero"
      aria-label="Summer clouds"
      data-state={state}
      data-exposure-scale={animatedExposure}
    >
      <link rel="preload" as="image" href={poster} fetchPriority="high" />
      <div ref={stage} className="cloud-hero__stage" style={{ color: ink ?? undefined }}>
        <div
          ref={posterElement}
          className="cloud-hero__poster"
          role="img"
          aria-label="Towering summer clouds drawn in monochrome dots."
          style={{ maskImage: `url("${poster}")`, filter: `brightness(${animatedExposure})` }}
        />
        <canvas ref={canvas} className="cloud-hero__canvas" aria-hidden="true" />
      </div>
    </section>
  );
}
