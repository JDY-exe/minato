import type { JaAnimTextProps } from '../src/components/JaAnimText';

declare global {
  interface Window {
    videoTextureAllocations: number;
    samples: { time: number; speed: number }[];
    videoContextExtension: WEBGL_lose_context;
    firstVideoTime: number | null;
    updateJaAnimText(props: Partial<JaAnimTextProps>): void;
    unmountJaAnimText(): void;
    paletteFixture: {
      draw(inverted?: boolean): void;
      resetMetrics(): void;
      metrics(): { encodeCount: number; resizeCount: number };
      switchTheme(theme: 'light' | 'dark'): void;
    };
  }
}
