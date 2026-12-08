import { usePaletteDifference } from './use-palette-difference';
import type { PaletteDifferenceProps } from './use-palette-difference';

export function PaletteDifference(props: PaletteDifferenceProps) {
  const canvases = usePaletteDifference(props);
  return (
    <>
      {props.sections.map((section, index) => (
        <canvas
          key={section}
          ref={(element) => {
            canvases.current[index] = element;
          }}
          className="home-palette-background"
          aria-hidden="true"
        />
      ))}
    </>
  );
}
