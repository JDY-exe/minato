import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { useTheme } from '../ThemeProvider';
import { createPaletteRenderer } from './palette-renderer';

export type PaletteDifferenceProps = {
  target: RefObject<HTMLElement | null>;
  active: string | null;
  sections: readonly string[];
};

export function usePaletteDifference({ target, active }: PaletteDifferenceProps) {
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const renderer = useRef<ReturnType<typeof createPaletteRenderer> | null>(null);
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    const instance = createPaletteRenderer({ target, canvases, theme: resolvedTheme });
    renderer.current = instance;
    return () => {
      instance.dispose();
      renderer.current = null;
    };
  }, [resolvedTheme, target]);
  useEffect(() => {
    renderer.current?.animate();
  }, [active, resolvedTheme]);
  return canvases;
}
