#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseDiff } from '../lib/parse.mjs';
import { makeStory, cut } from '../lib/story.mjs';
import { playerHTML } from '../lib/player.mjs';
import { parseArgs } from 'node:util';

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true, options: {
      title: { type: 'string' }, help: { type: 'boolean', short: 'h' }
    }
  });
  if (values.help) {
    console.log('Usage: diffstage [--title "Change notes"] [input.diff] > replay.html\nReads UTF-8 unified diff from stdin or one file. Writes a self-contained HTML replay to stdout.');
  } else {
    if (positionals.length > 1 || (!positionals.length && process.stdin.isTTY)) {
      throw new Error('Pass one file, or pipe a Git diff to stdin. Use --help for examples.');
    }
    if (values.title && values.title.length > 100) throw new Error('Title must be at most 100 characters.');
    let buffer;
    if (positionals.length) {
      buffer = readFileSync(positionals[0]);
    } else {
      const chunks = [];
      let count = 0;
      for await (const chunk of process.stdin) {
        count += chunk.byteLength;
        if (count > 16 * 1024 * 1024) throw new Error('Input exceeds 16 MiB.');
        chunks.push(chunk);
      }
      buffer = Buffer.concat(chunks);
    }
    const data = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    const story = makeStory(parseDiff(data), values.title);
    process.stdout.write(playerHTML(cut(story)));
  }
} catch (error) {
  console.error('diffstage: ' + error.message.replaceAll(/\p{Cc}/gu, ' '));
  process.exitCode = 2;
}
