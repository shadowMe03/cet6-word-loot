import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const dist = new URL('../dist/', import.meta.url);
const files = ['cards', 'new-cards', 'beta-cards', 'expansion', 'season', 'spotlight','core','reading','voyage','rail','mail','lexicon', 'evidence', 'grading', 'collections', 'series', 'mastery', 'practice'];
const source = files.map(name => readFileSync(new URL('../src/'+name+'.js', dist), 'utf8')).join('\n');
const api = vm.runInNewContext(source + `
  const state = { practice: {} };
  ({CARDS, series, alternatePrints, senseCopies, printCard, collectPrint, repeatWeight, contextItem, practicePrompt});
`);
const card = id => api.CARDS.find(word => word.id === id);

test('counts persist beyond the history limit and illustrations only split counts for different meanings', () => {
  const saved = {collection:{484:70, 319:10}, alternates:{484:18, 319:3}, history:[]};
  for (const alternate of [true, false]) assert.equal(api.senseCopies(card(484), alternate, saved), 70);
  assert.equal(api.senseCopies(card(319), false, saved), 7);
  assert.equal(api.senseCopies(card(319), true, saved), 3);
  assert.deepEqual([0,4,5,7,8,11,12,1000].map(api.repeatWeight), [1,1,.7,.7,.5,.5,.35,.35]);
});

test('the fifth copy immediately reduces the base draw share, keeping a separate sense available', () => {
  const progress = {collection:{319:4}, alternates:{}};
  const bank = card(319);
  const pool = api.series.all.pools.find(p => p.entries.some(e => e.card === bank));
  const entries = pool.entries;
  pool.entries = entries.filter(e => e.card === bank);
  const start = api.series.all.pools.slice(0,api.series.all.pools.indexOf(pool)).reduce((n,p)=>n+p.rate,0);
  const draw = () => {
    const sequence = [(start + .1)/100, .71];
    return api.collectPrint('all', progress, () => sequence.shift());
  };
  try {
    assert.equal(draw().alternate, false);
    assert.equal(draw().alternate, true);
    assert.equal(progress.collection[319], 6);
    assert.equal(progress.alternates[319], 1);
  } finally { pool.entries = entries; }
});

test('every noun and verb draw matches its part of speech, including alternate meanings', () => {
  for (const theme of ['noun','verb']) {
    for (const {entries} of api.series[theme].pools) {
      for (const entry of entries) {
        const printed = api.printCard(entry.card, entry.alternate);
        assert.ok(printed.pos.split(' / ').includes(theme === 'noun' ? 'n.' : 'v.'), printed.word);
      }
    }
  }
});

test('each alternate meaning has a matching cloze, recall hint and two recordings', () => {
  const editions = Object.entries(api.alternatePrints);
  assert.equal(editions.length, 414);
  const senses = editions.filter(([,e]) => e.sense);
  assert.equal(senses.length, 233);
  for (const [id,edition] of senses) {
    const other = api.printCard(card(Number(id)), true);
    const item = api.contextItem(other);
    assert.equal(item.audio,'sense');
    assert.equal(item.example, edition.sense.example);
    assert.ok(api.practicePrompt(other,'context',true,item).includes('____'), id);
    assert.ok(api.practicePrompt(other,'recall',true,item).includes(edition.sense.meaning));
    for (const accent of ['us','gb']) {
      assert.ok(statSync(new URL('assets/audio/'+accent+'/'+id+'-sense.mp3',dist)).size>500);
    }
  }
});
