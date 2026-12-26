import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDiff } from '../lib/parse.mjs';

const headers = '--- a/example.txt\n+++ b/example.txt\n';
const replacement = headers + '@@ -2 +3 @@\n-before\n+after\n';

test('tracks exact offsets, empty lines, signs, section text and unchanged context', () => {
  const patch = [
    'diff --git a/src/view.js b/src/view.js',
    'index 012abc3..023fff1 100644',
    '--- a/src/view.js',
    '+++ b/src/view.js',
    '@@ -7,3 +7,4 @@ function draw() {',
    '     start();',
    '-    stop();',
    '+    render();',
    '+',
    ' }',
    '@@ -100,0 +102 @@',
    '+last',
    '\\ No newline at end of file',
  ].join('\r\n');
  const result = parseDiff('\ufeff' + patch);
  assert.deepEqual(result, {
    additions: 3, deletions: 1, files: [{
      path: 'src/view.js', oldPath: null, status: 'modified', additions: 3, deletions: 1,
      hunks: [
        {
          header: '@@ -7,3 +7,4 @@ function draw() {', context: 'function draw() {', oldStart: 7, newStart: 7,
          lines: [
            { kind: 'context', text: '    start();', oldNo: 7, newNo: 7 },
            { kind: 'del', text: '    stop();', oldNo: 8, newNo: null },
            { kind: 'add', text: '    render();', oldNo: null, newNo: 8 },
            { kind: 'add', text: '', oldNo: null, newNo: 9 },
            { kind: 'context', text: '}', oldNo: 9, newNo: 10 },
          ],
        },
        {
          header: '@@ -100,0 +102 @@', context: '', oldStart: 100, newStart: 102,
          lines: [{ kind: 'add', text: 'last', oldNo: null, newNo: 102 }],
        },
      ],
    }],
  });
});

test('recognizes plain unified patches with timestamps and no final newline on either side', () => {
  const patch = [
    'diff -ru old/notes new/notes',
    '--- old/notes\t2025-01-01 10:00:00 +0000',
    '+++ new/notes\t2025-01-01 10:00:01 +0000',
    '@@ -1 +1 @@',
    '-hello',
    '\\ No newline at end of file',
    '+goodbye',
    '\\ No newline at end of file',
  ].join('\n');
  const [file] = parseDiff(patch).files;
  assert.equal(file.path, 'new/notes');
  assert.equal(file.oldPath, 'old/notes');
  assert.equal(file.status, 'modified');
  assert.deepEqual(file.hunks[0].lines.map(line => line.text), ['hello', 'goodbye']);
});

test('header-like text stays inside a hunk and repeated file sections stay separate', () => {
  const patch = headers + '@@ -1,2 +1,2 @@\n--- old\n+++ new\n-___\n+diff --git a/x b/x\n';
  const result = parseDiff(patch + replacement + replacement);
  assert.equal(result.files.length, 3);
  assert.equal(result.deletions, 4);
  assert.equal(result.additions, 4);
  assert.deepEqual(result.files[0].hunks[0].lines.map(line => line.text),
    ['-- old', '++ new', '___', 'diff --git a/x b/x']);
  assert.deepEqual(result.files[1], result.files[2]);
});

test('Git path quoting handles UTF-8 byte runs, tabs, quotes and backslashes', () => {
  const name = String.raw`\344\270\255\346\226\207 \t\"a\"\\notes`;
  const patch = [
    `diff --git "a/${name}" "b/${name}"`,
    `--- "a/${name}"\t`,
    `+++ "b/${name}"\t`,
    '@@ -1 +1 @@', '-old', '+new',
  ].join('\n');
  assert.equal(parseDiff(patch).files[0].path, '中文 \t"a"\\notes');
});

test('adds, deletes and empty files preserve display names and zero-side numbering', () => {
  const patch = [
    'diff --git a/x y.txt b/x y.txt',
    'new file mode 100644',
    'index 0000000..1234567',
    '--- /dev/null', '+++ b/x y.txt\t', '@@ -0,0 +1,2 @@', '+first', '+second',
    '--- a/old.txt', '+++ /dev/null', '@@ -1 +0,0 @@', '-gone',
    'diff --git a/empty b/empty', 'new file mode 100644', 'index 0000000..e69de29',
    'diff --git a/dropped b/dropped', 'deleted file mode 100644', 'index e69de29..0000000',
  ].join('\n');
  const { files, additions, deletions } = parseDiff(patch);
  assert.deepEqual([additions, deletions], [2, 1]);
  assert.deepEqual(files.map(f => [f.status, f.path, f.oldPath]), [
    ['added', 'x y.txt', null], ['deleted', 'old.txt', null],
    ['added', 'empty', null], ['deleted', 'dropped', null],
  ]);
  assert.deepEqual(files[0].hunks[0].lines.map(l => [l.oldNo, l.newNo]), [[null, 1], [null, 2]]);
  assert.deepEqual(files[1].hunks[0].lines[0], { kind: 'del', text: 'gone', oldNo: 1, newNo: null });
});

test('rename and copy metadata carry paths even when mixed with text changes', () => {
  const patch = [
    'diff --git a/path space b/new name', 'similarity index 90%',
    'rename from path space', 'rename to new name',
    'index 1234..abcd 100644', '--- a/path space\t', '+++ b/new name\t', '@@ -1 +1 @@', '-x', '+y',
    'diff --git "a/\\344\\270\\255" b/backup', 'similarity index 100%',
    'copy from "\\344\\270\\255"', 'copy to backup',
  ].join('\n');
  const { files } = parseDiff(patch);
  assert.deepEqual(files.map(f => [f.status, f.oldPath, f.path, f.hunks.length]), [
    ['renamed', 'path space', 'new name', 1], ['copied', '中', 'backup', 0],
  ]);
});

test('only metadata is needed for binary summaries and permission changes', () => {
  const patch = [
    'diff --git a/src b/run me b/src b/run me', 'old mode 100644', 'new mode 100755',
    'diff --git a/bin data b/bin data', 'new file mode 100644', 'index 0000000..1234567',
    'Binary files /dev/null and b/bin data differ',
    'Binary files a/this and that and b/this and that differ',
  ].join('\n');
  const { files } = parseDiff(patch);
  assert.deepEqual(files.map(f => [f.path, f.status]), [
    ['src b/run me', 'mode'], ['bin data', 'binary'], ['this and that', 'binary'],
  ]);
  assert.ok(files.every(f => !f.additions && !f.deletions && !f.hunks.length));
});

test('rejects malformed, truncated and context-only hunks instead of showing partial results', () => {
  for (const body of [
    '', '@@ -1 +1 @@\n line', '@@ -0,0 +0,0 @@', '@@ -0 +1 @@\n-old\n+new',
    '@@ -1,2 +1 @@\n-old\n+new', '@@ -1 +1 @@\n-old\n-extra\n+new',
    '@@ -1 +1 @@\n-old\n+new\n+extra', '@@ -1 +1 @@\ninvalid',
    '@@ -9007199254740991 +1 @@\n-old\n+new', '@@@ -1,2 -1,2 +1,2 @@@',
  ]) assert.throws(() => parseDiff(replacement + headers + body), /Line \d+:/, body);
});

test('reports invalid paths, missing metadata and unsupported formats', () => {
  for (const input of [
    '', '\n', 'hello', '--- name', '--- /dev/null\n+++ /dev/null',
    '--- /dev/null\n+++ b/file\n@@ -1 +1 @@\n-x\n+y',
    '--- "a/\\377"\n+++ b/file', '--- "a/\\x"\n+++ b/file', '--- "a/file\n+++ b/file',
    'diff --git a/a b/a', 'diff --git a/a b/a\nindex 1111111..2222222 100644',
    'diff --git a/other b/other\n' + replacement,
    'diff --git a/a b/a\ndeleted file mode 100644\nindex 4c2503a..0000000',
    'diff --git a/a b/b\nrename from a', 'diff --git a/a b/b\nsimilarity index 90%',
    'diff --git a/x b/x\nold mode 100644', 'diff --git a/x b/x\nold mode 100644\nnew mode 100644',
    'diff --cc name', 'diff --combined name', 'diff --git a/x b/x\nGIT binary patch',
    'Binary files a/x and b/x', '\x1b[32mdiff --git a/a b/a', replacement + '\0',
  ]) assert.throws(() => parseDiff(input), Error, input);
});

test('recognizes empty files in Git repositories using SHA-256 object names', () => {
  const patch = 'diff --git a/a b/a\nnew file mode 100644\nindex 0000000..473a0f4';
  assert.equal(parseDiff(patch).files[0].status, 'added');
});

test('checks type and input budgets before attempting to parse', () => {
  assert.throws(() => parseDiff(null), TypeError);
  assert.throws(() => parseDiff('x'.repeat(4 * 1024 * 1024 + 1)), /4,194,304/);
  assert.throws(() => parseDiff('\n'.repeat(100_001)), /100,000/);
});
