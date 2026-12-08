import '../../src/styles/index.css';
import '../../src/site.css';
import { createPaletteRenderer } from '../../src/components/PaletteDifference/palette-renderer';

const theme = new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : 'light';
document.documentElement.dataset.theme = theme;
document.body.innerHTML = `<div class="home-composition"><section class="cloud-hero" data-state="ready" data-exposure-scale="1"><div class="cloud-hero__stage"></div></section>
<nav class="home-sections"><a class="home-section" style="left:30%;top:40%">Box</a></nav>
<span class="home-japanese-label" style="left:19.3%;top:27.7%;font-size:48px">プロフィール</span>
<canvas class="home-palette-background"></canvas></div>`;
const target = document.querySelector<HTMLElement>('nav')!;
const output = document.querySelector<HTMLCanvasElement>('.home-palette-background')!;
const source = document.createElement('canvas');
source.width = 257;
source.height = 193;
const context = source.getContext('2d')!;
const pixels = context.createImageData(source.width, source.height);
const refs = { target: { current: target }, canvases: { current: [output] }, theme };
let renderer = createPaletteRenderer(refs);
let encodeCount = 0,
  resizeCount = 0;
const encode = HTMLCanvasElement.prototype.toDataURL;
HTMLCanvasElement.prototype.toDataURL = function (...args) {
  encodeCount++;
  return encode.apply(this, args);
};
for (const property of ['width', 'height']) {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, property)!;
  Object.defineProperty(HTMLCanvasElement.prototype, property, {
    ...descriptor,
    set(value) {
      resizeCount++;
      descriptor.set!.call(this, value);
    },
  });
}
function draw(inverted = false) {
  for (let y = 0; y < source.height; y++)
    for (let x = 0; x < source.width; x++) {
      const offset = (y * source.width + x) * 4;
      pixels.data[offset + 3] = Boolean((x + y) % 2) !== inverted ? 255 : 0;
    }
  context.putImageData(pixels, 0, 0);
  window.dispatchEvent(new CustomEvent('cloud-frame', { detail: source }));
}
Object.assign(window, {
  paletteFixture: {
    draw,
    resetMetrics() {
      encodeCount = 0;
      resizeCount = 0;
    },
    metrics: () => ({ encodeCount, resizeCount }),
    switchTheme(next: 'light' | 'dark') {
      renderer.dispose();
      refs.theme = next;
      renderer = createPaletteRenderer(refs);
      document.documentElement.dataset.theme = next;
    },
  },
});
draw();
