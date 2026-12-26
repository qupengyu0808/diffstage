import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseDiff } from '../lib/parse.mjs';
import { makeStory, cut, validateStory, frameAt } from '../lib/story.mjs';
import { playerHTML } from '../lib/player.mjs';
import { mp4Track } from '../lib/video.mjs';

const demo = readFileSync(new URL('../examples/retry.diff', import.meta.url), 'utf8');
const example = () => makeStory(parseDiff(demo));
const row = (kind, text) => ({ kind, text, oldNo: null, newNo: null });

test('the three-scene example has stable cuts and an end frame', () => {
  const movie = cut(example());
  assert.equal(movie.duration, 12);
  for (const [time, expected] of [[-2, 0], [3.99, 0], [4, 1], [7.9, 1], [8, 2], [12, 2], [14, 2]]) {
    assert.equal(frameAt(movie, time).index, expected);
  }
  assert.equal(frameAt(movie, 12).phase, 1);
});

test('hiding a scene removes its data from the player, not the project', () => {
  const story = example();
  story.scenes[0].seconds = 9;
  story.scenes[1].enabled = false;
  const copy = validateStory(JSON.parse(JSON.stringify(story)));
  assert.deepEqual(copy, story);
  assert.equal(cut(copy).duration, 13);
  assert.doesNotMatch(playerHTML(cut(copy)), /MAX_DELAY|src\/delay\.ts/);
  assert.match(JSON.stringify(copy), /MAX_DELAY/);
});

test('serialized playback treats markup in filenames, lines and captions as text', () => {
  const bad = '</script><img src=x onerror=alert(1)>';
  const story = example();
  story.title = bad;
  story.scenes[0].caption = bad;
  story.scenes[0].file = bad;
  story.scenes[0].lines[0].text = bad;
  const html = playerHTML(cut(story));
  assert.ok(!html.includes(bad));
  assert.equal(html.match(/<script[ >]/gi).length, 2);
  const data = html.split('type="application/json">')[1].split('</script>')[0];
  assert.deepEqual(JSON.parse(data), cut(story));
});

test('scene selection and bounds are validated before rendering a saved project', () => {
  for (const edit of [
    s => s.version = 99, s => s.theme = 'toString', s => s.ratio = '__proto__',
    s => s.scenes = [], s => s.scenes.forEach(r => r.enabled = false),
    s => s.scenes[0].lines[0].kind = '<p>', s => s.scenes[0].seconds = 0.5,
    s => s.scenes[0].lines[0].oldNo = -2, s => s.scenes[0].file = 'a'.repeat(8193)
  ]) {
    const story = example();
    edit(story);
    assert.throws(() => validateStory(story));
  }
});

test('long patches keep every changed line exactly once, with no context-only scenes', () => {
  for (let n = 0; n < 100; n++) {
    const lines = Array.from({ length: n + 12 }, (_, i) =>
      row(i % (n % 9 + 1) ? 'context' : i % 2 ? 'add' : 'del', 'line ' + i));
    const scenes = makeStory({ files: [{ path: 'test', status: 'modified', hunks: [{ lines }] }] }).scenes;
    const edits = list => list.filter(l => l.kind !== 'context').map(l => l.text);
    assert.ok(scenes.every(s => s.lines.length <= 10 && edits(s.lines).length > 0));
    assert.deepEqual(edits(scenes.flatMap(s => s.lines)), edits(lines));
  }
});

test('renames retain the original name even with content hunks', () => {
  const file = { path: 'new.js', oldPath: 'legacy.js', status: 'renamed',
    hunks: [{ lines: [row('del','foo'), row('add','bar')] }] };
  const story = makeStory({ files: [file] });
  assert.equal(story.scenes.length, 2);
  assert.deepEqual(story.scenes[0].lines.map(l=>l.text), ['legacy.js','new.js']);
  assert.match(playerHTML(cut(story)), /legacy\.js/);
});

test('long replacements focus on the first differing character', () => {
  const pre = 'a'.repeat(110);
  const patch = '--- a/a\n+++ b/a\n@@ -1 +1 @@\n-' + pre + '3\n+' + pre + '4';
  assert.deepEqual(cut(makeStory(parseDiff(patch))).focus, [[110, 110]]);
});

test('oversized projects are rejected instead of dropping changes', () => {
  const added = n => '--- /dev/null\n+++ b/main\n@@ -0,0 +1,' + n + ' @@\n' + '+ok\n'.repeat(n);
  assert.equal(makeStory(parseDiff(added(1200))).scenes.length, 120);
  assert.throws(() => makeStory(parseDiff(added(1201))), /120 scenes/);
});

test('CLI accepts UTF-8 text and rejects bad data without writing a partial page', () => {
  const cli = fileURLToPath(new URL('../bin/diffstage.mjs', import.meta.url));
  for (const [input, code] of [[demo, 0], ['bad', 2], [Buffer.from([0xff]), 2]]) {
    const r = spawnSync(process.execPath, [cli, '--title', 'Review'], { encoding: 'utf8', input, windowsHide: true });
    assert.equal(r.status, code);
    if (code) {
      assert.equal(r.stdout,'');
      assert.match(r.stderr,/^diffstage:/);
    } else assert.match(r.stdout, /^<!doctype html>/);
  }
});

test('the MP4 muxer records a single chunk with the correct size and offset', async () => {
  const data = { width: 1600, height: 900, fps: 24, avcc: Uint8Array.of(1,2,3),
    keys: [1], frames: [Uint8Array.of(7,8,9),Uint8Array.of(10,11)] };
  const blob = mp4Track(data);
  assert.equal(blob.type,'video/mp4');
  const bytes = Buffer.from(await blob.arrayBuffer());
  assert.equal(bytes.indexOf('ftyp'), 4);
  assert.equal(bytes.readUInt32BE(bytes.indexOf('stco')+12), bytes.indexOf('mdat')+4);
  assert.equal(bytes.readUInt32BE(bytes.indexOf('stsz')+12), 2);
  assert.equal(bytes.readUInt32BE(bytes.indexOf('stsz')+16), 3);
  assert.throws(() => mp4Track({ ...data, keys: [] }), /keyframe/);
});
