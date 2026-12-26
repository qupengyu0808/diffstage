import { frameAt } from './story.mjs';

// This renderer is shared by the editor, video frames and the exported player.
export function paint(canvas, movie, time, poster = false) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const { scene, index, phase: progress } = frameAt(movie, time);
  const phase = poster ? 0.8 : progress;
  const [base, mid, highlight, ink, accent] = {
    lagoon: ['#a3aeff', '#7791fe', '#99ffe0', '#111c48', '#172e66'],
    ember: ['#ffd09c', '#ff805f', '#fce2af', '#4a1f29', '#6e2134'],
    paper: ['#ede9df', '#d9d8c8', '#fffef4', '#24352a', '#24483a'],
    night: ['#11142a', '#392b76', '#427dc3', '#fff', '#c4c1ff']
  }[movie.theme];
  const w = canvas.width, h = canvas.height;
  const wide = w > h, tall = h > w;
  const scale = w / (wide ? 1600 : 1080);
  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(t, 0)), 3);
  const pad = n => String(n).padStart(2, '0');
  const display = s => s.replace(/[\p{Cc}\p{Bidi_Control}]/gu, c => c === '\t' ? '  ' : '·');
  const sans = '"Segoe UI", "PingFang SC", "Microsoft YaHei", Helvetica, Arial, sans-serif';
  const mono = 'Consolas, "SFMono-Regular", "Liberation Mono", Menlo, monospace';
  function font(size, weight = 500, family = sans) {
    ctx.font = weight + ' ' + size + 'px ' + family;
  }
  function rect(x, y, width, height, radius, color) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function label(str, x, y, color, align = 'left') {
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  function fit(str, max, fromEnd = false) {
    let chars = Array.from(str.slice(0, 500));
    if (fromEnd) chars = Array.from(str.slice(-500));
    const truncated = str.length > 500;
    if (!truncated && ctx.measureText(str).width <= max) return str;
    let lo = 0, hi = chars.length;
    const shorten = n => fromEnd ? '…' + chars.slice(chars.length - n).join('') : chars.slice(0, n).join('') + '…';
    while (lo < hi) {
      const m = Math.ceil((lo + hi) / 2);
      if (ctx.measureText(shorten(m)).width <= max) lo = m;
      else hi = m - 1;
    }
    return shorten(lo);
  }
  function wrapped(str, width, lines) {
    const out = [];
    let current = '';
    for (const piece of str.match(/\s+|[a-zA-Z0-9_$]+|./gu) ?? []) {
      if (current && ctx.measureText(current + piece).width > width && out.length < lines - 1) {
        out.push(current.trim());
        current = '';
      }
      current += piece;
    }
    if (current) out.push(current.trim());
    return out;
  }
  function code(str, x, y, available, focus) {
    let start = 0;
    if (focus > 0 && (focus > 400 || ctx.measureText(display(str.slice(0, focus + 4))).width > available)) {
      start = Math.max(0, focus - 18);
      while (start < focus && ctx.measureText(display(str.slice(start, focus))).width > available * 0.45) start++;
      if (/[\udc00-\udfff]/.test(str[start])) start--;
    }
    const line = fit((start > 0 ? '…' : '') + display(str.slice(start, start + 2048)), available);
    const tokens = line.match(/\/\/.*|# .*|"[^"]*?"|'[^']*?'|[a-zA-Z_$][\w$]*|\d+(?:\.\d+)?|[^\w$"']+|./gu) ?? [];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      let color = '#e2e5f8';
      if (/^(?:\/\/|# )/.test(t)) color = '#97a4bd';
      else if (/^["']/.test(t)) color = '#ffd592';
      else if (/^\d/.test(t)) color = '#ffaf9d';
      else if (/^(?:def|import|if|let|const|test|for|function|int|new|in|var|fn|as|export|from|return|throw|async|await|try|catch|else|class|match|pub|type|interface|true|false|null)$/.test(t)) color = '#ccaafc';
      else if (/^\w/.test(t) && tokens[i + 1]?.startsWith('(')) color = '#8cdeff';
      label(t, x, y, color);
      x += ctx.measureText(t).width;
    }
  }

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.direction = 'ltr';
  const gradient = ctx.createLinearGradient(0, 0, w * 0.85, h);
  gradient.addColorStop(0, base);
  gradient.addColorStop(0.52, mid);
  gradient.addColorStop(1, highlight);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  // Slow light and contour movement remains continuous between cuts.
  const drift = Math.sin(time / 3);
  const cx = w * (0.77 + drift * 0.09);
  const glow = ctx.createRadialGradient(cx, -0.02 * h, 0, cx, 0, w * 0.68);
  glow.addColorStop(0, highlight + 'b5');
  glow.addColorStop(1, highlight + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.lineWidth = Math.max(1, scale);
  ctx.strokeStyle = movie.theme === 'night' ? '#ffffff20' : '#ffffff54';
  for (let i = 0; i < 21; i++) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.1, h * (0.48 + i * 0.028));
    ctx.bezierCurveTo(w * 0.3, h * (1.48 - i * 0.03), w * 0.86, h * (0.22 + drift * 0.18 - i * 0.035), w * 1.2, h * (0.15 + i * 0.026));
    ctx.stroke();
  }

  const enter = ease(phase * 5.5);
  const leave = index < movie.scenes.length - 1 ? ease((phase - 0.91) / 0.09) : 0;
  const margin = Math.round(w * (wide ? 0.08 : 0.055));
  const bw = w - 2 * margin;
  const titleY = tall ? h * 0.145 : h * 0.089;
  const titleSize = (wide ? 40 : 38) * scale;
  const fileSize = (wide ? 25 : 26) * scale;
  const capSize = (wide ? 34 : 37) * scale;
  font(titleSize, 700);
  label(fit(display(movie.title), bw * 0.82), margin, titleY, ink);
  font(fileSize, 600, mono);
  label(pad(index + 1) + ' / ' + pad(movie.scenes.length), w - margin, titleY, accent, 'right');

  const headerH = (wide ? 78 : 86) * scale;
  const maxBoxHeight = h * (tall ? 0.53 : 0.67);
  const rowH = Math.min((wide ? 56 : tall ? 78 : 64) * scale, (maxBoxHeight - headerH - 46 * scale) / scene.lines.length);
  const boxH = headerH + Math.max(scene.lines.length, tall ? 5 : 4) * rowH + 46 * scale;
  const top = Math.round(h * (tall ? 0.471 : 0.48) - boxH * 0.5);
  const unit = Math.min((wide ? 33 : 31) * scale, rowH * 0.65);
  ctx.save();
  ctx.translate(0, (1 - enter) * 39 * scale - leave * 38 * scale);
  ctx.globalAlpha = (0.42 + 0.58 * enter) * (1 - leave * 0.9);
  ctx.shadowColor = '#0b11295c';
  ctx.shadowBlur = 48 * scale;
  ctx.shadowOffsetY = 24 * scale;
  rect(margin, top, bw, boxH, 25 * scale, '#131729');
  ctx.shadowColor = 'transparent';
  ctx.clip();
  ctx.fillStyle = '#1c2135';
  ctx.fillRect(margin, top, bw, headerH);
  ctx.fillStyle = '#30364a';
  ctx.fillRect(margin, top + headerH, bw, 1.7 * scale);

  font(fileSize, 600, mono);
  const fileY = top + headerH / 2;
  const left = margin + 31 * scale;
  label('⌘', left, fileY, '#9ba5cb');
  const rename = scene.status === 'renamed' || scene.status === 'copied';
  const fileBadge = rename && scene.lines[0].oldNo === null && scene.lines[0].kind === 'del' ?
    scene.status.toUpperCase() : scene.part || (scene.status !== 'modified' ? scene.status.toUpperCase() : '');
  label(fit(display(scene.file.slice(-800)), bw - (fileBadge ? 260 : 115) * scale, true), left + 44 * scale, fileY, '#f1f2fb');
  label(fileBadge, w - left, fileY, '#b5bed8', 'right');

  const changes = scene.lines.filter(l => l.kind !== 'context');
  const firstY = top + headerH + (boxH - headerH - scene.lines.length * rowH) / 2;
  const maxNumber = Math.max(1, ...scene.lines.map(l => l.newNo ?? l.oldNo ?? 0));
  const numSize = Math.min(unit * 0.74, 25 * scale);
  const gutter = Math.max(78 * scale, (String(maxNumber).length * 0.63 + 1.2) * numSize);
  const textX = margin + gutter + 55 * scale;
  const textWidth = w - margin - textX - 27 * scale;
  font(unit, 500, mono);
  const longest = Math.max(1, ...scene.lines.map(l => ctx.measureText(display(l.text.slice(0, 240))).width));
  const textSize = unit * Math.max(0.72, Math.min(1, textWidth / longest));
  let changed = 0;
  for (const [i, line] of scene.lines.entries()) {
    const y = firstY + i * rowH, midY = y + rowH / 2;
    const add = line.kind === 'add';
    const number = line.kind === 'del' ? line.oldNo : line.newNo;
    const tint = add ? '#66edba' : '#ff9098';
    const animated = line.kind !== 'context';
    let reveal = 1;
    if (animated) {
      const delay = 0.07 + (changed++ / Math.max(1, changes.length - 1)) * 0.38;
      reveal = ease((phase - delay) / 0.17);
      rect(margin, y, bw * reveal, rowH, 0, add ? '#194039' : '#442739');
      rect(margin, y, 6 * scale, rowH, 0, tint);
    }
    font(numSize, 500, mono);
    label(number ?? '', margin + gutter, midY, animated ? tint : '#929dbb', 'right');
    ctx.save();
    ctx.globalAlpha *= animated ? 0.14 + 0.86 * reveal : 0.86;
    if (animated) {
      font(unit, 600, mono);
      label(add ? '+' : '−', margin + gutter + 26 * scale, midY, tint, 'center');
    }
    font(textSize, 500, mono);
    code(line.text, textX + (1 - reveal) * 22 * scale, midY, textWidth, movie.focus[index][i]);
    ctx.restore();
  }
  ctx.restore();

  if (scene.caption) {
    ctx.save();
    ctx.globalAlpha = (0.3 + 0.7 * ease(phase * 3)) * (1 - leave);
    font(capSize, 600);
    const lines = wrapped(display(scene.caption), bw, tall ? 4 : 2);
    const step = capSize * 1.27;
    lines.forEach((s, i) => label(fit(s, bw), w / 2, h * (tall ? 0.833 : 0.906) + step * (i - (lines.length - 1) / 2), ink, 'center'));
    ctx.restore();
  }
  const barW = (bw - 8 * scale * Math.min(movie.scenes.length - 1, 16)) / Math.min(movie.scenes.length, 17);
  const barCount = Math.min(movie.scenes.length, 17);
  const step = movie.scenes.length > 17 ? time / movie.duration * barCount : index + progress;
  for (let i = 0; i < barCount; i++) {
    const x = margin + i * (barW + 8 * scale), y = h * 0.974;
    rect(x, y, barW, 5 * scale, 2 * scale, ink + '33');
    if (step > i) rect(x, y, barW * Math.min(1, step - i), 5 * scale, 2 * scale, ink);
  }
  ctx.restore();
}
