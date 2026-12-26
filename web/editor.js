const $ = id => document.getElementById(id);
const icons = {
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M2 12h20 M12 2q-8 10 0 20 8-10 0-20',
  upload: 'M12 16V3m-5 5 5-5 5 5 M4 14v6h16v-6',
  download: 'M12 3v12m-5-5 5 5 5-5 M4 15v5h16v-5',
  pen: 'M4 16 17 3l4 4L8 20l-5 1z M14 6l4 4',
  lock: 'M5 10h14v11H5z M8 10V7q0-4 4-4t4 4v3 M12 14v3',
  prev: 'M5 5v14M19 5 8 12l11 7z',
  next: 'M19 5v14M5 5l11 7-11 7z',
  play: 'M7 4l13 8-13 8z',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  max: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  sliders: 'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9 M10 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M18 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M12 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  type: 'M4 8V5h16v3m-8-3v15m-4 0h8',
  layers: 'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
  left: 'M20 12H4m7-7-7 7 7 7',
  right: 'M4 12h16m-7-7 7 7-7 7',
  undo: 'M4 10h10a6 6 0 0 1 0 12h-2 M10 4l-6 6 6 6',
  eye: 'M2 12q10-16 20 0-10 16-20 0 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  hidden: 'M3 3l18 18 M9 5.5Q16 3 22 12l-2 3 M17 18Q9 23 2 12l3-4',
  x: 'M5 5l14 14M5 19 19 5',
  example: 'M3 5v6h6 M3 11a9 9 0 1 1 2 7',
  folder: 'M3 6q0-2 2-2h5l3 3h6q2 0 2 2v9q0 2-2 2H5q-2 0-2-2z M3 10h18'
};
function el(tag, name, value) {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (value != null) node.textContent = value;
  return node;
}
function svg(node, name) {
  const fill = ['play','pause'].includes(name) ? 'currentColor' : 'none';
  node.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="' + fill + '" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' + icons[name] + '"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(node => svg(node, node.dataset.icon));

const texts = {
  zh: {
    language: 'EN', import: '导入', export: '导出', local: '仅在本机处理',
    title: '短片标题', previous: '上一个片段', next: '下一个片段', play: '播放', pause: '暂停',
    full: '切换全屏', style: '画面风格', caption: '片段字幕', duration: '片段时长',
    scenes: '分镜', back: '将当前片段前移', forward: '将当前片段后移', undo: '撤销上一次编辑',
    eye: '排除此片段', hidden: '加入此片段', last: '至少保留一个片段',
    seek: '跳转播放时间', file: '选择文件', example: '载入示例', close: '关闭',
    importTitle: '导入代码变更', importGuide: '粘贴统一格式的 diff，或选择 .diff、.patch 或 DiffStage 项目文件。可用下面的命令生成补丁。',
    apply: '生成分镜', patch: '补丁或项目 JSON', exportTitle: '导出作品', edit: '可为此片段添加说明',
    review: '导出前请核对代码。HTML 包含选中片段的完整行，项目文件还保留已排除的片段。',
    fileCount: n => n + ' 个文件', sample: '示例', hint: '空格键播放或暂停，左右方向键切换片段。',
    demoTitle: '让请求按预期重试', notes: ['最多尝试三次，最后一次失败立即抛出异常。','每次等待时间加倍，最长不超过 8 秒。','用测试锁定请求次数，防止重复调用。'],
    defaultTitle: '代码变更', drop: '松开导入补丁或项目', saved: '已导出', cancel: '取消', making: '正在编码',
    replace: '替换当前作品？请先导出 JSON，以便保留未保存的编辑。',
    formats: [
      ['MP4','视频短片','H.264 无声视频 · 24 fps · 最长 120 秒'],
      ['HTML','离线播放器','带播放和进度控制，只包含选中片段'],
      ['PNG','当前画面','保存预览中的这一帧'],
      ['JSON','可编辑项目','保留所有片段和设置，下次可重新导入']
    ],
    theme: ['海湾','日落','暖纸','极夜'], oversize: '文件过大，请拆分为 16 MiB 以内的文件。',
    readError: '文件读取失败，请使用 UTF-8 编码。', chooseOne: '请一次选择一个文件。',
    noCodec: '当前环境无法编码 H.264，请用桌面版 Chrome 或 Edge 打开，或导出 HTML。',
    tooLong: '视频最长 120 秒，请缩短片段，或选择 HTML 播放器。', aspect: '画面比例'
  },
  en: {
    language: '中文', import: 'Import', export: 'Export', local: 'Local only',
    title: 'Video title', previous: 'Previous scene', next: 'Next scene', play: 'Play', pause: 'Pause',
    full: 'Toggle full screen', style: 'Stage style', caption: 'Scene caption', duration: 'Duration',
    scenes: 'Storyboard', back: 'Move scene left', forward: 'Move scene right', undo: 'Undo last edit',
    eye: 'Hide this scene', hidden: 'Include this scene', last: 'Keep at least one scene',
    seek: 'Playback position', file: 'Choose file', example: 'Load example', close: 'Close',
    importTitle: 'Import changes', importGuide: 'Paste a unified diff or choose a .diff, .patch or DiffStage project. To get a patch, try this command.',
    apply: 'Build scenes', patch: 'Patch or project JSON', exportTitle: 'Export', edit: 'Describe this change',
    review: 'Review your code before sharing. HTML includes complete lines from the selected scenes. Project files also include hidden scenes.',
    fileCount: n => n + (n === 1 ? ' file' : ' files'), sample: 'Example', hint: 'Space to play or pause. Use the arrow keys to change scenes.',
    demoTitle: 'Smarter retries', notes: ['Stop after the third attempt and surface the last error.','Double the wait after each failure, up to eight seconds.','Guard against extra calls with a regression test.'],
    defaultTitle: 'Change notes', drop: 'Drop a diff or project file', saved: 'Exported', cancel: 'Cancel', making: 'Encoding',
    replace: 'Replace the current work? Save a JSON project first to keep unsaved changes.',
    formats: [
      ['MP4','Video clip','Silent H.264 · 24 fps · Up to 120 seconds'],
      ['HTML','Offline player','Playback controls and selected scenes'],
      ['PNG','Current frame','Capture the exact preview frame'],
      ['JSON','Editable project','All scenes and settings for your next session']
    ],
    theme: ['Lagoon','Ember','Paper','Night'], oversize: 'Split files larger than 16 MiB before importing.',
    readError: 'Could not read this file. Save it as UTF-8 first.', chooseOne: 'Choose one file at a time.',
    noCodec: 'H.264 unavailable. Use desktop Chrome or Edge, or export HTML.',
    tooLong: 'MP4 is limited to 120 seconds. Shorten the video or export HTML.', aspect: 'Aspect ratio'
  }
};
const preview = $('canvas');
let lang = navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
let t = texts[lang];
let story, movie, active, clock = 0, playing = false, start = 0, request, controller, poster = true;
let example = true, dirty = false, savedStory = '', undoList = [];
const pad = n => String(n).padStart(2, '0');
const timeString = n => pad(Math.floor(n / 60)) + ':' + pad(Math.floor(n % 60));
function label(node, text) {
  node.title = text;
  node.setAttribute('aria-label', text);
}
function slider(node) {
  node.style.setProperty('--pos', ((+node.value - +node.min) / (+node.max - +node.min) * 100) + '%');
}
function sizeTitle() {
  const ctx = document.createElement('canvas').getContext('2d');
  const css = getComputedStyle($('title'));
  ctx.font = css.fontWeight + ' ' + css.fontSize + ' ' + css.fontFamily;
  $('title').style.width = Math.ceil(ctx.measureText($('title').value || t.title).width + 12) + 'px';
}
function languages() {
  t = texts[lang];
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.body.dataset.hint = t.drop;
  document.querySelectorAll('[data-text]').forEach(n => n.textContent = t[n.dataset.text]);
  document.querySelectorAll('[data-label]').forEach(n => label(n, t[n.dataset.label]));
  label($('title'), t.title);
  $('title').placeholder = t.title;
  label($('caption'), t.caption);
  $('caption').placeholder = t.edit;
  label($('themes'), t.style);
  label($('ratios'), t.aspect);
  $('source').placeholder = 'diff --git a/src/main.ts b/src/main.ts\n--- a/src/main.ts\n+++ b/src/main.ts\n@@ -1 +1 @@\n-const n = 0;\n+const n = 1;';
  $('status').textContent = t.hint;
  $('formats').replaceChildren();
  for (const [ext, title, detail] of t.formats) {
    const button = el('button');
    button.dataset.format = ext;
    const note = el('span', null, title);
    note.append(el('small', null, detail));
    button.append(el('b', null, ext), note);
    button.onclick = () => output(ext);
    $('formats').append(button);
  }
  $('themes').replaceChildren();
  const gradients = [['#919aff','#99ffe0'],['#ff895c','#ffdbac'],['#d8d9c7','#fffef4'],['#362874','#438fd4']];
  looks.forEach((theme, i) => {
    const button = el('button');
    button.dataset.theme = theme;
    label(button, t.theme[i]);
    button.style.setProperty('--a', gradients[i][0]);
    button.style.setProperty('--b', gradients[i][1]);
    const tile = el('div', 'tile');
    tile.append(el('span'), el('span'), el('span'));
    button.append(tile);
    button.onclick = () => editStyle('theme', theme);
    $('themes').append(button);
  });
}
function syncStyle() {
  const [w, h] = ratios[story.ratio];
  if (preview.width !== w || preview.height !== h) {
    preview.width = w;
    preview.height = h;
  }
  for (const node of document.querySelectorAll('[data-ratio]')) node.setAttribute('aria-pressed', String(story.ratio === node.dataset.ratio));
  for (const node of document.querySelectorAll('[data-theme]')) node.setAttribute('aria-pressed', String(story.theme === node.dataset.theme));
}
function pause() {
  playing = false;
  cancelAnimationFrame(request);
  svg($('play').firstElementChild, 'play');
  label($('play'), t.play);
}
function scrub(target, force = false, still = false) {
  poster = still;
  clock = Math.max(0, Math.min(movie.duration, target));
  const frame = frameAt(movie, clock);
  if (frame.scene !== active || force) {
    active = frame.scene;
    $('caption').value = active.caption;
    $('seconds').value = active.seconds;
    $('secondsValue').textContent = active.seconds + 's';
    slider($('seconds'));
    $('selected').textContent = pad(frame.index + 1) + ' / ' + pad(movie.scenes.length);
    $('previous').disabled = frame.index === 0;
    $('next').disabled = frame.index === movie.scenes.length - 1;
    const pos = story.scenes.indexOf(active);
    $('back').disabled = pos === 0;
    $('forward').disabled = pos === story.scenes.length - 1;
    const track = $('track');
    [...track.children].forEach((node, i) => {
      node.classList.toggle('active', i === pos);
      node.querySelector('.pick').setAttribute('aria-pressed', String(i === pos));
    });
    const card = track.children[pos];
    if (card) {
      const here = card.getBoundingClientRect(), bounds = track.getBoundingClientRect();
      if (here.right > bounds.right || here.left < bounds.left) track.scrollLeft += here.left - bounds.left - 2;
    }
  }
  $('seek').value = clock;
  slider($('seek'));
  $('time').textContent = timeString(clock);
  paint(preview, movie, clock, poster);
}
function tick() {
  scrub((performance.now() - start) / 1000);
  if (clock >= movie.duration) pause();
  else request = requestAnimationFrame(tick);
}
function toggle() {
  if (playing) return pause();
  if (clock >= movie.duration) clock = 0;
  playing = true;
  svg($('play').firstElementChild, 'pause');
  label($('play'), t.pause);
  start = performance.now() - clock * 1000;
  tick();
}
function jump(scene) {
  pause();
  let time = 0;
  for (const item of movie.scenes) {
    if (item === scene) return scrub(time, true, true);
    time += item.seconds;
  }
}
function checkpoint() {
  pause();
  undoList.push({ story: { ...story, scenes: story.scenes.map(s => ({ ...s })) }, id: active.id });
  if (undoList.length > 30) undoList.shift();
  $('undo').disabled = false;
  dirty = true;
  $('status').textContent = t.hint;
}
function cards() {
  const track = $('track');
  track.replaceChildren();
  for (const [i, scene] of story.scenes.entries()) {
    const card = el('div', scene.enabled ? 'card' : 'card off');
    const pick = el('button', 'pick');
    const head = el('div', 'sceneHead');
    const info = el('div', 'sceneInfo');
    head.append(el('span', 'counter', pad(i + 1)), el('strong', null, scene.file.split('/').pop() + (scene.part ? ' · ' + scene.part : '')));
    const counts = kind => scene.lines.filter(l => l.kind === kind).length;
    if (['modified','added','deleted'].includes(scene.status) && (counts('add') || counts('del'))) {
      info.append(el('span', 'plus', '+' + counts('add')), el('span', 'minus', '−' + counts('del')));
    } else info.append(el('span', '', scene.status));
    info.append(el('span', 'duration', scene.seconds + 's'));
    pick.append(head, info);
    pick.title = scene.file;
    pick.onclick = () => scene.enabled ? jump(scene) : flip(scene);
    const visible = el('button', 'plain eye');
    const symbol = el('i');
    svg(symbol, scene.enabled ? 'eye' : 'hidden');
    visible.append(symbol);
    visible.disabled = scene.enabled && movie.scenes.length === 1;
    label(visible, visible.disabled ? t.last : scene.enabled ? t.eye : t.hidden);
    visible.onclick = () => flip(scene);
    card.append(pick, visible);
    track.append(card);
  }
}
function refresh(id) {
  pause();
  movie = cut(story);
  $('title').value = story.title;
  sizeTitle();
  $('fileMeta').textContent = (example ? t.sample + ' · ' : '') + t.fileCount(new Set(movie.scenes.map(s => s.file)).size);
  $('sceneCount').textContent = movie.scenes.length;
  $('end').textContent = timeString(movie.duration);
  $('seek').max = movie.duration;
  $('undo').disabled = !undoList.length;
  syncStyle();
  cards();
  jump(movie.scenes.find(s => s.id === id) || movie.scenes[0]);
}
function loadStory(next, isExample = false) {
  dirty = false;
  example = isExample;
  story = next;
  savedStory = JSON.stringify(next);
  undoList = [];
  refresh();
  $('status').textContent = t.hint;
}
function sampleStory() {
  const sample = makeStory(parseDiff(demo), t.demoTitle);
  sample.scenes.forEach((s, i) => s.caption = t.notes[i] || '');
  loadStory(sample, true);
}
function editStyle(field, value) {
  if (story[field] === value) return;
  checkpoint();
  story[field] = movie[field] = value;
  syncStyle();
  scrub(clock, false, poster);
}
function flip(scene) {
  if (scene.enabled && movie.scenes.length < 2) return;
  checkpoint();
  scene.enabled = !scene.enabled;
  refresh(scene.enabled ? scene.id : active.id);
}
function move(direction) {
  const i = story.scenes.indexOf(active);
  const j = i + direction;
  if (!story.scenes[j]) return;
  checkpoint();
  [story.scenes[i], story.scenes[j]] = [story.scenes[j], story.scenes[i]];
  refresh(active.id);
}
function undo() {
  if (!undoList.length) return;
  const previous = undoList.pop();
  story = previous.story;
  dirty = JSON.stringify(story) !== savedStory;
  refresh(previous.id);
}

$('play').onclick = preview.onclick = toggle;
$('previous').onclick = () => jump(movie.scenes[movie.scenes.indexOf(active) - 1]);
$('next').onclick = () => jump(movie.scenes[movie.scenes.indexOf(active) + 1]);
$('back').onclick = () => move(-1);
$('forward').onclick = () => move(1);
$('undo').onclick = undo;
$('seek').oninput = () => { pause(); scrub(+$('seek').value); };
$('fullscreen').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await $('monitor').requestFullscreen();
};
if (!document.fullscreenEnabled) $('fullscreen').hidden = true;
for (const node of document.querySelectorAll('[data-ratio]')) node.onclick = () => editStyle('ratio', node.dataset.ratio);
$('language').onclick = () => {
  lang = lang === 'en' ? 'zh' : 'en';
  languages();
  if (example && !dirty && !undoList.length) sampleStory();
  else refresh(active.id);
};
for (const field of ['title', 'caption', 'seconds']) {
  const input = $(field);
  let editing = false;
  input.onblur = input.onchange = () => { editing = false; };
  input.onfocus = () => pause();
  input.oninput = () => {
    if (!editing) checkpoint();
    editing = true;
    if (field === 'title') {
      story.title = movie.title = input.value;
      sizeTitle();
    } else if (field === 'caption') active.caption = input.value;
    else {
      active.seconds = +input.value;
      movie = cut(story);
      $('secondsValue').textContent = active.seconds + 's';
      $('end').textContent = timeString(movie.duration);
      $('seek').max = movie.duration;
      slider(input);
      cards();
      return jump(active);
    }
    scrub(clock, false, poster);
  };
}
window.addEventListener('resize', sizeTitle);
window.addEventListener('beforeunload', event => {
  if (dirty) { event.preventDefault(); event.returnValue = true; }
});
document.addEventListener('keydown', event => {
  if (document.querySelector('dialog[open]') || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target.matches('input,textarea,button')) return;
  if (['Space','ArrowLeft','ArrowRight'].includes(event.code)) {
    event.preventDefault();
    if (event.code === 'Space') toggle();
    else $(event.code === 'ArrowLeft' ? 'previous' : 'next').click();
  }
});

function okToReplace() {
  return !dirty || confirm(t.replace);
}
$('reset').onclick = () => { if (okToReplace()) sampleStory(); };
// A slow disk read must not replace a later drop, paste or edit.
let sourceVersion = 0;
function sourceChanged(message = '') {
  sourceVersion++;
  $('importError').textContent = message;
  $('apply').disabled = false;
}
function clearSource(message) {
  $('source').value = '';
  sourceChanged(message);
}
$('source').oninput = () => sourceChanged();
function importer() {
  pause();
  clearSource();
  $('importBox').showModal();
}
$('importBtn').onclick = importer;
$('choose').onclick = () => $('file').click();
async function readFile(file) {
  if (file.size > 16 * 1024 * 1024) return clearSource(t.oversize);
  clearSource();
  const version = sourceVersion;
  $('apply').disabled = true;
  try {
    const bytes = await file.arrayBuffer();
    if (version !== sourceVersion) return;
    $('source').value = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    if (version === sourceVersion) $('importError').textContent = t.readError;
  } finally {
    if (version === sourceVersion) $('apply').disabled = false;
  }
}
$('file').onchange = async e => {
  if (e.target.files[0]) await readFile(e.target.files[0]);
  e.target.value = '';
};
window.ondragover = e => {
  if (!e.dataTransfer.types.includes('Files')) return;
  e.preventDefault();
  if (!$('exportBox').open) document.body.classList.add('drop');
};
window.ondragleave = () => document.body.classList.remove('drop');
window.ondrop = e => {
  document.body.classList.remove('drop');
  if (!e.dataTransfer.types.includes('Files')) return;
  e.preventDefault();
  if ($('exportBox').open) return;
  if (!$('importBox').open) importer();
  if (e.dataTransfer.files.length !== 1) clearSource(t.chooseOne);
  else readFile(e.dataTransfer.files[0]);
};
$('apply').onclick = () => {
  try {
    const text = $('source').value;
    const project = text.trimStart().startsWith('{') ? validateStory(JSON.parse(text)) : makeStory(parseDiff(text), t.defaultTitle);
    if (!okToReplace()) return;
    loadStory(project);
    $('importBox').close();
  } catch (e) {
    $('importError').textContent = e.message;
  }
};
$('importBox').onclose = () => clearSource();
for (const node of document.querySelectorAll('[data-close]')) {
  node.onclick = () => node.closest('dialog').close();
}
$('exportBtn').onclick = () => {
  pause();
  $('spec').textContent = ratios[movie.ratio].join(' × ') + '  ·  ' + timeString(movie.duration);
  $('exportError').textContent = '';
  $('exportBox').showModal();
};
$('exportBox').onclose = $('cancel').onclick = () => controller?.abort();
function saveFile(blob, ext) {
  const anchor = el('a');
  anchor.download = 'diffstage.' + ext.toLowerCase();
  const url = URL.createObjectURL(blob);
  anchor.href = url;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function showProgress(fraction) {
  $('progressText').textContent = t.making + ' · ' + Math.round(fraction * 100) + '%';
  document.querySelector('progress').value = fraction;
}
async function output(ext) {
  if (controller) return;
  $('exportError').textContent = '';
  try {
    let blob;
    if (ext === 'MP4') {
      if (movie.duration > 120) throw new Error(t.tooLong);
      controller = new AbortController();
      $('formats').hidden = true;
      $('progress').hidden = false;
      showProgress(0);
      blob = await encodeVideo(movie, showProgress, controller.signal);
      controller.signal.throwIfAborted();
    } else if (ext === 'HTML') {
      blob = new Blob([playerHTML(movie)], { type: 'text/html;charset=utf-8' });
    } else if (ext === 'PNG') {
      blob = await new Promise(resolve => preview.toBlob(resolve));
      if (!blob) throw new Error('PNG export failed.');
    } else if (ext === 'JSON') {
      savedStory = JSON.stringify(story);
      blob = new Blob([savedStory], { type: 'application/json' });
      dirty = false;
    }
    saveFile(blob, ext);
    $('exportBox').close();
    $('status').textContent = t.saved + ' · diffstage.' + ext.toLowerCase();
  } catch (e) {
    if (e.name !== 'AbortError') $('exportError').textContent =
      e.name === 'NotSupportedError' || e.message.startsWith('H.264') ? t.noCodec : e.message;
  } finally {
    $('progress').hidden = true;
    $('formats').hidden = false;
    controller = null;
  }
}

languages();
sampleStory();
