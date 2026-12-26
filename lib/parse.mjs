const diffEscapes = { a: '\x07', b: '\b', t: '\t', n: '\n', v: '\v', f: '\f', r: '\r', '"': '"', '\\': '\\' };
const diffUtf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
// Git's empty blob IDs (SHA-1 and SHA-256), including support for abbreviated IDs.
const emptyBlobIds = [
  'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391',
  '473a0f4c3be8a93681a267e3b1e9a7dcda1185436fe141f7749120a303721813',
];

function diffError(line, message) {
  throw new Error(`Line ${line + 1}: ${message}`);
}

function diffPath(value, line) {
  if (value.startsWith('"')) {
    if (!/^"(?:[^"\\]|\\.)*"$/u.test(value)) diffError(line, 'Unclosed or invalid quoted path.');
    // Git quotes bytes, so decode consecutive octal escapes as one UTF-8 run.
    value = value.slice(1, -1).replace(/(?:\\[0-3][0-7]{2})+|\\./gu, run => {
      if (run.length === 2) {
        if (!Object.hasOwn(diffEscapes, run[1])) diffError(line, 'Invalid path escape.');
        return diffEscapes[run[1]];
      }
      const bytes = new Uint8Array(run.length / 4);
      for (let k = 0; k < bytes.length; k++) bytes[k] = parseInt(run.slice(k * 4 + 1, k * 4 + 4), 8);
      try {
        return diffUtf8.decode(bytes);
      } catch {
        diffError(line, 'Quoted path is not valid UTF-8.');
      }
    });
  }
  if (!value || value.includes('\0')) diffError(line, 'Invalid or missing file path.');
  return value;
}

function diffNames(before, after, line) {
  if (before === '/dev/null') before = null;
  if (after === '/dev/null') after = null;
  if ((!before || before.startsWith('a/')) && (!after || after.startsWith('b/'))) {
    if (before) before = before.slice(2);
    if (after) after = after.slice(2);
  }
  if ((!before && !after) || before === '' || after === '') diffError(line, 'Missing file name.');
  return { before, after };
}

function diffPair(pair, separator, line) {
  // Git leaves spaces unquoted. Prefer identical halves for names containing
  // the separator itself, then look for a quoted or b/-prefixed second path.
  const middle = (pair.length - separator.length) / 2;
  let split = -1;
  if (Number.isInteger(middle) && pair.startsWith(separator, middle)) {
    const left = pair.slice(0, middle);
    const right = pair.slice(middle + separator.length);
    if (left === right || (left.startsWith('a/') && right === 'b/' + left.slice(2))) split = middle;
  }
  if (pair.startsWith('"')) split = pair.match(/^"(?:[^"\\]|\\.)*"/u)?.[0].length ?? -1;
  if (split < 0) split = pair.indexOf(separator + '"');
  if (split < 0) split = pair.indexOf(separator + 'b/');
  if (split < 0) split = pair.indexOf(separator);
  if (split < 1 || !pair.startsWith(separator, split)) diffError(line, 'Expected two paths.');
  return diffNames(diffPath(pair.slice(0, split), line), diffPath(pair.slice(split + separator.length), line), line);
}

/** Parse ordinary Git or unified patches in file order, including repeated sections. */
export function parseDiff(text) {
  if (typeof text !== 'string') throw new TypeError('Expected a diff as text.');
  if (text.length > 4 * 1024 * 1024) throw new RangeError('Diff exceeds 4,194,304 UTF-16 code units.');
  if (text.includes('\0')) throw new Error('Unexpected NUL byte. Provide a text diff, not a binary file.');
  const rows = text.replace(/^\ufeff/, '').split(/\r?\n/, 100_002);
  if (rows.at(-1) === '') rows.pop();
  if (rows.length > 100_000) throw new RangeError('Diff exceeds 100,000 lines.');
  let i = 0;
  const at = prefix => rows[i]?.startsWith(prefix);
  const fail = message => diffError(i, message);

  function readHunk(file) {
    const header = rows[i];
    const match = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(?:[ \t](.*))?$/u.exec(header);
    if (!match) fail('Invalid hunk header. Expected @@ -start,count +start,count @@.');
    const oldStart = Number(match[1]);
    const newStart = Number(match[3]);
    const oldCount = Number(match[2] ?? 1);
    const newCount = Number(match[4] ?? 1);
    if (!Number.isSafeInteger(oldStart + oldCount) || !Number.isSafeInteger(newStart + newCount) ||
        (!oldStart && oldCount) || (!newStart && newCount) || (!oldCount && !newCount)) {
      fail('Invalid hunk range.');
    }
    if ((file.status === 'added' && oldCount) || (file.status === 'deleted' && newCount)) {
      fail('Hunk range conflicts with /dev/null.');
    }
    const lines = [];
    let old = oldStart;
    let next = newStart;
    let changed = false;
    i++;
    // Trust the declared ranges, not apparent file headers in the source text.
    while (old < oldStart + oldCount || next < newStart + newCount) {
      const mark = rows[i]?.[0];
      if (mark !== ' ' && mark !== '+' && mark !== '-') fail('Incomplete hunk. Check the line counts.');
      const kind = mark === '+' ? 'add' : mark === '-' ? 'del' : 'context';
      const oldNo = mark === '+' ? null : old++;
      const newNo = mark === '-' ? null : next++;
      if (old > oldStart + oldCount || next > newStart + newCount) fail('Hunk exceeds its declared line counts.');
      if (mark === '+') file.additions++;
      if (mark === '-') file.deletions++;
      if (mark !== ' ') changed = true;
      lines.push({ kind, text: rows[i++].slice(1), oldNo, newNo });
      if (rows[i] === '\\ No newline at end of file') i++;
    }
    if (!changed) fail('Hunk has no added or deleted lines.');
    file.hunks.push({ header, context: (match[5] ?? '').trim(), oldStart, newStart, lines });
  }

  function readFile() {
    let names;
    let status;
    let mode = false;
    let related;
    let objects;
    const git = at('diff --git ');
    if (git) {
      names = diffPair(rows[i].slice(11), ' ', i);
      i++;
      const seen = new Set();
      while (i < rows.length) {
        const meta = /^(index|similarity index|dissimilarity index|old mode|new file mode|deleted file mode|rename from|copy from) (.*)$/u.exec(rows[i]);
        if (!meta) break;
        const [, key, value] = meta;
        if (seen.has(key)) fail('Repeated Git metadata.');
        seen.add(key);
        if (key === 'index') {
          if (!/^[\da-f]+\.\.[\da-f]+(?: [0-7]{6})?$/i.test(value)) fail('Invalid Git index line.');
          objects = value.toLowerCase().split(' ', 1)[0].split('..');
        } else if (key.endsWith(' index')) {
          if (!/^(?:100|\d{1,2})%$/.test(value)) fail('Invalid similarity score.');
        } else if (key.endsWith('mode')) {
          if (!/^[0-7]{6}$/.test(value) || mode || status) fail('Invalid or conflicting file mode.');
          if (key === 'old mode') {
            i++;
            if (!/^new mode [0-7]{6}$/.test(rows[i]) || rows[i].slice(9) === value) fail('Expected a changed new mode.');
            mode = true;
          } else {
            status = key === 'new file mode' ? 'added' : 'deleted';
          }
        } else {
          if (status) fail('Conflicting Git file operations.');
          const before = diffPath(value, i++);
          const to = key === 'rename from' ? 'rename to ' : 'copy to ';
          if (!at(to)) fail(`Missing ${to.trim()} path.`);
          const after = diffPath(rows[i].slice(to.length), i);
          if (before === after) fail('Source and destination must differ.');
          related = { before, after };
          status = key === 'rename from' ? 'renamed' : 'copied';
        }
        i++;
      }
      if (seen.has('similarity index') && !related) fail('Missing rename or copy paths.');
    }
    if (at('GIT binary patch')) fail('Binary patch payloads are unsupported. Use git diff without --binary.');
    const expected = related ?? names;
    const binary = at('Binary files ');
    const unified = at('--- ');
    if (binary) {
      if (!rows[i].endsWith(' differ')) fail('Incomplete binary file header.');
      names = diffPair(rows[i].slice(13, -7), ' and ', i);
      status = 'binary';
      i++;
    } else if (unified) {
      const before = diffPath(rows[i].slice(4).split('\t', 1)[0], i);
      i++;
      if (!at('+++ ')) fail('Expected a +++ file header after ---.');
      const after = diffPath(rows[i].slice(4).split('\t', 1)[0], i);
      names = diffNames(before, after, i);
      if (expected && names.before && names.after &&
          (related || expected.before === expected.after) &&
          (names.before !== expected.before || names.after !== expected.after)) {
        fail('File names disagree with the Git header.');
      }
      const operation = !names.before ? 'added' : !names.after ? 'deleted' : null;
      if ((operation && status && operation !== status) ||
          (!operation && (status === 'added' || status === 'deleted'))) fail('Contradictory file headers.');
      status ??= operation ?? 'modified';
      i++;
      if (!at('@@ ')) fail('Expected a hunk starting with @@ after the file headers.');
    } else if (mode) {
      status ??= 'mode';
    }
    if (objects && !binary && !unified && objects[0] !== objects[1]) {
      // A deleted file can lack a body with --irreversible-delete. Reporting
      // zero deleted lines in that case would make the preview misleading.
      const content = status === 'added' ? objects[1] : status === 'deleted' ? objects[0] : null;
      if (!content || !emptyBlobIds.some(id => id.startsWith(content))) fail('Missing patch body for changed file.');
    }
    if (!status) fail('Expected a unified diff or a complete Git change.');
    if (related) names = related;
    const path = names.after ?? names.before;
    const oldPath = names.before && names.before !== path ? names.before : null;
    const file = { path, oldPath, status, additions: 0, deletions: 0, hunks: [] };
    if (unified) while (at('@@ ')) readHunk(file);
    return file;
  }

  const result = { files: [], additions: 0, deletions: 0 };
  while (i < rows.length) {
    if (rows[i] === '') { i++; continue; }
    if (at('diff --cc ') || at('diff --combined ') || at('@@@')) fail('Combined merge diffs are unsupported.');
    if (at('\x1b[')) fail('Use a plain text patch without color codes.');
    if (/^diff (?:-[a-zA-Z]*u|--unified)/.test(rows[i])) {
      i++;
      if (!at('--- ') && !at('Binary files ')) fail('Expected a unified file header.');
    }
    const file = readFile();
    result.files.push(file);
    result.additions += file.additions;
    result.deletions += file.deletions;
  }
  if (!result.files.length) throw new Error('No changes found. Provide a Git or unified diff.');
  return result;
}
