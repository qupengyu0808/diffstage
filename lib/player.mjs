import { frameAt, ratios } from './story.mjs';
import { paint } from './paint.mjs';

function playMovie(movie) {
  const canvas = document.querySelector('canvas');
  const button = document.querySelector('button');
  const seek = document.querySelector('input');
  const readout = document.querySelector('output');
  const show = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  const draw = time => {
    seek.value = time;
    readout.textContent = show(time) + ' / ' + show(movie.duration);
    paint(canvas, movie, time);
  };
  let playing = false, start, request;
  function tick() {
    const time = (performance.now() - start) / 1000;
    draw(Math.min(time, movie.duration));
    if (time >= movie.duration) pause();
    else request = requestAnimationFrame(tick);
  }
  function pause() {
    playing = false;
    cancelAnimationFrame(request);
    button.textContent = '▶';
    button.setAttribute('aria-label', 'Play');
  }
  function toggle() {
    if (playing) return pause();
    if (+seek.value >= movie.duration) seek.value = 0;
    playing = true;
    button.textContent = 'Ⅱ';
    button.setAttribute('aria-label', 'Pause');
    start = performance.now() - Number(seek.value) * 1000;
    tick();
  }
  button.onclick = canvas.onclick = toggle;
  seek.max = movie.duration;
  seek.oninput = () => { pause(); draw(Number(seek.value)); };
  document.title = movie.title || 'DiffStage';
  draw(0);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) toggle();
  else {
    paint(canvas, movie, movie.scenes[0].seconds * 0.8);
    pause();
  }
}

// Serialize data separately from executable code. Never inline raw patch text in markup.
export function playerHTML(movie) {
  const [width, height] = ratios[movie.ratio];
  const encoded = JSON.stringify(movie).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e');
  const functions = [frameAt, paint, playMovie].map(fn => fn.toString()).join('\n');
  return [
    '<!doctype html><html lang="en"><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; base-uri \'none\'">',
    '<title>DiffStage</title><style>',
    'body{margin:0;background:#0f1016;color:#fff;font:14px system-ui;display:grid;min-height:100dvh;place-items:center}',
    'main{width:min(96vw, (100dvh - 80px) * ' + width / height + ');max-width:1600px}',
    'canvas{width:100%;display:block;cursor:pointer;border-radius:12px}footer{display:flex;align-items:center;gap:1rem;margin-top:12px}',
    'button{border:0;font:18px system-ui;background:#c6f776;color:#161a21;width:42px;height:42px;border-radius:50%;cursor:pointer}',
    'input{flex:1;min-width:20px;accent-color:#c6f776}output{font-variant-numeric:tabular-nums}</style>',
    '<main><canvas width="' + width + '" height="' + height + '"></canvas>',
    '<footer><button aria-label="Play">▶</button><input type="range" step="any" min="0" aria-label="Time"><output></output></footer></main>',
    '<script id="movie" type="application/json">' + encoded + '<' + '/script>',
    '<script>' + functions + '\nplayMovie(JSON.parse(document.querySelector("#movie").textContent));<' + '/script></html>'
  ].join('\n');
}
