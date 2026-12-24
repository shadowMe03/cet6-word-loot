import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const dist = new URL('../dist/', import.meta.url);
const scripts = ['cards.js', 'new-cards.js', 'beta-cards.js', 'expansion.js', 'season.js', 'spotlight.js','core.js','reading.js','voyage.js','rail.js','mail.js','lexicon.js', 'evidence.js', 'grading.js', 'collections.js'].map(file => readFileSync(new URL('../src/'+file, dist), 'utf8'));
const { cards, prints, render } = runInNewContext(scripts.join('\n') +
  '\n;({ cards: CARDS, prints: alternatePrints, render: cardImage })');

test('each card and alternate print renders its own illustration', () => {
  const hashes = new Map();
  const paths = new Set();
  for (const card of cards) {
    for (const alternate of prints[card.id] ? [false, true] : [false]) {
      const owner = card.word + (alternate ? ' (alternate)' : '');
      const html = render(card, false, alternate);
      const src = html.match(/<img\b[^>]*\bsrc="([^"]+)"/)?.[1];
      assert.ok(src, owner + ' lacks an image');
      assert.match(html, /<img\b[^>]*\balt="[^"]+"/);
      assert.ok(!paths.has(src), owner + ' reuses ' + src);
      paths.add(src);
      const file = readFileSync(new URL(src, dist));
      assert.equal(file.toString('ascii', 8, 12), 'WEBP', src);
      const hash = createHash('sha256').update(file).digest('hex');
      assert.ok(!hashes.has(hash), owner + ' duplicates ' + hashes.get(hash));
      hashes.set(hash, owner);
      for (const [, motion] of html.matchAll(/\bsrcset="([^"]+)"/g)) {
        assert.ok(readFileSync(new URL(motion, dist)).length, motion);
      }
    }
  }
});
