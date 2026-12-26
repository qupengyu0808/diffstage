export const ratios = { wide: [1600, 900], square: [1080, 1080], tall: [900, 1600] };
export const looks = ['lagoon', 'ember', 'paper', 'night'];
export const maxScenes = 120;

// Keep short hunks together. On long hunks, discard only surplus unchanged rows.
function pages(lines) {
  if (lines.length <= 10) return [lines];
  const rows = [];
  let start = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].kind === 'context') continue;
    if (i - start >= 5 && rows.length) {
      rows.push(lines[start]);
      rows.push(null);
      start = i - 1;
    }
    start = Math.max(start, i - 2);
    while (start <= i) rows.push(lines[start++]);
  }
  if (rows.length && start < lines.length) rows.push(lines[start]);
  const result = [];
  let chunk = [];
  for (const line of rows) {
    if (line === null || chunk.length === 10) {
      if (chunk.some(r => r.kind !== 'context')) result.push(chunk);
      chunk = [];
    }
    if (line) chunk.push(line);
  }
  if (chunk.some(r => r.kind !== 'context')) result.push(chunk);
  return result;
}

function metadata(file) {
  const row = (kind, text) => ({ kind, text, oldNo: null, newNo: null });
  if (file.oldPath) return [row('del', file.oldPath), row('add', file.path)];
  return [row('context', file.path)];
}

export function makeStory(parsed, title = 'Change notes') {
  const scenes = [];
  for (const file of parsed.files) {
    if (file.path.length > 8192 || file.oldPath?.length > 8192) throw new Error('File path exceeds 8,192 characters.');
    const parts = file.hunks.length ? file.hunks.flatMap(h => pages(h.lines)) : [metadata(file)];
    if (file.hunks.length && file.oldPath) parts.unshift(metadata(file));
    for (const [i, lines] of parts.entries()) {
      if (scenes.length >= maxScenes) throw new Error('Over 120 scenes. Select fewer files or reduce the diff.');
      scenes.push({
        id: scenes.length + 1,
        file: file.path,
        status: file.status,
        lines,
        caption: '',
        part: parts.length > 1 ? (i + 1) + '/' + parts.length : '',
        seconds: 4,
        enabled: true
      });
    }
  }
  if (!scenes.length) throw new Error('No changed lines to show.');
  return { version: 1, title, theme: 'lagoon', ratio: 'wide', scenes };
}

export function validateStory(raw) {
  const text = (s, max) => typeof s === 'string' && s.length <= max;
  const bad = () => { throw new Error('This is not a valid DiffStage v1 project.'); };
  if (!raw || raw.version !== 1 || !text(raw.title, 100) || !looks.includes(raw.theme) ||
      !Object.hasOwn(ratios, raw.ratio) || typeof raw.ratio !== 'string' ||
      !Array.isArray(raw.scenes) || !raw.scenes.length || raw.scenes.length > maxScenes) bad();
  const scenes = raw.scenes.map((s, i) => {
    if (!s || !text(s.file, 8192) || !text(s.caption, 160) || !text(s.part, 20) ||
        !['modified', 'added', 'deleted', 'renamed', 'copied', 'binary', 'mode'].includes(s.status) ||
        !Number.isInteger(s.seconds) || s.seconds < 2 || s.seconds > 12 ||
        typeof s.enabled !== 'boolean' || !Array.isArray(s.lines) || !s.lines.length || s.lines.length > 10) bad();
    const lines = s.lines.map(line => {
      const number = n => n === null || (Number.isSafeInteger(n) && n >= 0);
      if (!line || !['del', 'add', 'context'].includes(line.kind) || !text(line.text, 4194304) ||
          !number(line.oldNo) || !number(line.newNo)) bad();
      return { kind: line.kind, text: line.text, oldNo: line.oldNo, newNo: line.newNo };
    });
    return { id: i + 1, file: s.file, status: s.status, caption: s.caption, part: s.part,
      lines, seconds: s.seconds, enabled: s.enabled };
  });
  if (!scenes.some(s => s.enabled)) bad();
  return { version: 1, title: raw.title, theme: raw.theme, ratio: raw.ratio, scenes };
}

// Find the meaningful window of a long replacement once, not on every video frame.
function focusPoints(scene) {
  const lines = scene.lines;
  const focus = lines.map(line => Math.max(0, line.text.search(/\S/)));
  let i = 0;
  while (i < lines.length) {
    if (lines[i].kind !== 'del') { i++; continue; }
    const before = i;
    while (lines[i]?.kind === 'del') i++;
    const after = i;
    while (lines[i]?.kind === 'add') i++;
    for (let n = 0; n < Math.min(after - before, i - after); n++) {
      const a = lines[before + n].text, b = lines[after + n].text;
      let k = 0;
      while (k < a.length && k < b.length && a[k] === b[k]) k++;
      if (k < a.length || k < b.length) focus[before + n] = focus[after + n] = k;
    }
  }
  return focus;
}

export function cut(story) {
  const scenes = story.scenes.filter(s => s.enabled);
  return { ...story, scenes, focus: scenes.map(focusPoints), duration: scenes.reduce((total, s) => total + s.seconds, 0) };
}

export function frameAt(movie, time) {
  time = Math.min(movie.duration, Math.max(0, time));
  let start = 0;
  for (const [index, scene] of movie.scenes.entries()) {
    if (time < start + scene.seconds || index === movie.scenes.length - 1) {
      return { index, start, phase: (time - start) / scene.seconds, scene };
    }
    start += scene.seconds;
  }
}
