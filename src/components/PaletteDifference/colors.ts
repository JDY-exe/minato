type RGB = [number, number, number];

export function rgb(value: string): RGB {
  return value.startsWith('#')
    ? ([1, 3, 5].map((offset) => parseInt(value.slice(offset, offset + 2), 16)) as RGB)
    : (value
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number) as RGB);
}

export function subtractionColors(ink: RGB, sky: RGB, palette: RGB[]) {
  const distance = (source: RGB, candidate: RGB) =>
    candidate.reduce((sum, channel, index) => sum + (channel - (255 - source[index])) ** 2, 0);
  // Assign distinct colors jointly so quantization
  // cannot collapse both sides of the dither mask to the same palette entry.
  let best = { ink: palette[0], sky: palette[1], distance: Infinity };
  for (const inkColor of palette)
    for (const skyColor of palette) {
      if (inkColor === skyColor) continue;
      const score = distance(ink, inkColor) + distance(sky, skyColor);
      if (score < best.distance) best = { ink: inkColor, sky: skyColor, distance: score };
    }
  return { ink: `rgb(${best.ink.join(' ')})`, sky: `rgb(${best.sky.join(' ')})` };
}
