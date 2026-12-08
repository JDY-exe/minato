import { useEffect, useRef, useState } from 'react';
import { createVideoPlayback } from './video-playback';
import { tweenCloudExposure } from './exposure-tween';
import { useTheme } from '../ThemeProvider';
import { cloudProfiles } from './cloud-settings';

const assetBase = `${import.meta.env.BASE_URL}clouds/`;

export function useCloudHero(exposureScale: number) {
  const { resolvedTheme } = useTheme();
  const section = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const posterElement = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'static'>('loading');
  const [generation, setGeneration] = useState(0);
  const currentExposure = useRef(exposureScale);
  const settings = cloudProfiles[resolvedTheme];
  const options = useRef({ settings, mode: resolvedTheme, exposureScale });
  const redraw = useRef<() => void>(() => {});
  useEffect(() => {
    options.current.settings = settings;
    options.current.mode = resolvedTheme;
    redraw.current();
  }, [settings, resolvedTheme]);
  useEffect(
    () =>
      tweenCloudExposure(currentExposure.current, exposureScale, (value) => {
        currentExposure.current = value;
        options.current.exposureScale = value;
        if (section.current) section.current.dataset.exposureScale = String(value);
        if (posterElement.current) posterElement.current.style.filter = `brightness(${value})`;
        redraw.current();
      }),
    [exposureScale],
  );

  useEffect(() => {
    const container = section.current!,
      element = canvas.current!,
      viewport = stage.current!;
    const playback = createVideoPlayback({
      container,
      canvas: element,
      viewport,
      getOptions: () => options.current,
      onState: setState,
      restart: () => setGeneration((n) => n + 1),
    });
    redraw.current = playback.redraw;
    return () => {
      redraw.current = () => {};
      playback.dispose();
    };
  }, [generation]);

  const poster = `${assetBase}${resolvedTheme === 'light' ? 'poster-light.webp' : 'poster.webp'}`;
  return {
    section,
    canvas,
    stage,
    posterElement,
    state,
    animatedExposure: currentExposure.current,
    ink: settings.ink,
    poster,
  };
}
