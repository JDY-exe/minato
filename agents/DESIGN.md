# yuan.tokyo

- Tokens: `src/styles/tokens.css`; reuse `src/components/`.
- Palette: `#E0FBFC`, `#C2DFE3`, `#9DB4C0`, `#5C6B73`, `#253237`; accent `#00B8C4`.
- Type: Source Sans 3 / Noto Sans JP body; Newsreader / Hina Mincho display; Google Sans Code mono.
- Preserve the logos' writing grid, outlined glyphs and worn vector rules; use `currentColor`.
- Inner pages use only the alt-logo at top left as a home link; no navbar.
- Homepage: full-viewport dithered clouds, a large noninteractive Logo at upper left, scattered Blog / About / Reach out boxes and a smaller theme switch. No footer, borders or visible scrollbar.
- MP4 clouds are dithered live with 2×2 Bayer dots over a flat sky: light ink `#9DB4C0`, dark ink `#5C6B73`. Subtracted box backgrounds use slate-700/900 with white text in light mode and slate-200/500 with slate-900 text in dark mode. Preserve the source dither and viewport alignment across every overlay; never independently resample its mask.
- Hover/focus expands a box from its center and hides siblings and logo; touch toggles sections. Active labels gain an aqua underline and bracketed arrow, except the theme switch has no arrow. Support keyboard input, Escape and reduced motion.
- Japanese labels use Hina Mincho with IME-like typing and solid tidal-700 in light mode, tidal-300 in dark mode. They replay on activation, stay readable without flicker and never intercept input. The theme prompt is centered; its Moon/Sun icon sits snugly beside the English label.
- Active boxes ease cloud exposure to 120% in light mode or 80% in dark mode; keep the sky flat and restore exposure on close. The theme switch names the destination mode, persists the choice and closes on activation.
- Horizontal hover-pointer flicks drive cloud time left/backward and right/forward with immediate response and stronger acceleration for faster gestures; momentum decays exponentially into idle in the last established direction. Brake at either endpoint and drift inward without wrapping. Keep the homepage one viewport; touch uses ambient playback. Pause while hidden/offscreen, clear pointer momentum on resume, and retain reduced-motion posters.
- Clicking Reach out replaces the homepage controls with LinkedIn and Email boxes; both remain visible during interaction. Escape or a background click restores home.
