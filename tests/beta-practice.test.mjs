import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const dist = new URL('../dist/', import.meta.url);
function sandbox() {
  const scope = vm.createContext({ URL });
  for (const file of ['cards.js', 'new-cards.js', 'beta-cards.js', 'expansion.js', 'season.js', 'spotlight.js','core.js','reading.js','voyage.js','rail.js','mail.js','lexicon.js', 'evidence.js', 'grading.js', 'collections.js', 'practice.js']) {
    vm.runInContext(readFileSync(new URL('../src/'+file, dist), 'utf8'), scope);
  }
  vm.runInContext('const state = { practice: {}, collection: {} }; function saveState() {}', scope);
  return code => vm.runInContext(code, scope);
}

test('all 6800 words have distinct identifiers, usable clozes and audio in both accents', () => {
  const run = sandbox();
  const words = run('CARDS');
  assert.equal(words.length, 6800);
  assert.equal(new Set(words.map(c => c.word.toLowerCase())).size, words.length);
  assert.equal(new Set(words.map(c => c.id)).size, words.length);
  for (const c of words) {
    const expected = c.answer || run('exampleForms')[c.id] || c.word;
    assert.match(c.example, new RegExp('\\b' + expected + '\\b', 'i'), c.word);
    for (const accent of ['us','gb']) {
      for (const kind of ['word','example']) {
        const path = new URL('assets/audio/'+accent+'/'+c.id+'-'+kind+'.mp3', dist);
        assert.ok(statSync(path).size > 500, path.href);
      }
    }
  }
});

test('mistakes are retained per mode after reload and cleared by a correct retry', () => {
  const run = sandbox();
  run('recordPractice("listen", 484, false); state.practice = normalizePractice(state.practice)');
  assert.equal(run('state.practice.listen[484].needsPractice'), true);
  assert.equal(run('practiceSchedule("listen",Date.now(),"mistakes").future[0].id'), 484);
  assert.equal(run('practiceSchedule("recall",Date.now(),"mistakes").future.length'), 0);
  run('recordPractice("listen", 484, true)');
  assert.equal(run('state.practice.listen[484].needsPractice'), false);
  assert.equal(run('practiceSchedule("listen",Date.now(),"mistakes").future.length'), 0);
  run('state.collection[484]=1');
  assert.equal(run('practiceSchedule("recall",Date.now(),"owned").unseen.length'), 1);
});

test('capitalization and common regional spellings are accepted, incorrect word forms are rejected', () => {
  const run = sandbox();
  assert.ok(run('acceptedAnswer(" jupiter ", "Jupiter")'));
  assert.ok(run('acceptedAnswer("flavor", "flavour")'));
  assert.ok(!run('acceptedAnswer("rotates", "rotate")'));
});

test('expanded vocabulary supports common spelling variants in both directions',()=>{
  const run=sandbox();
  for(const [uk,us] of [['fertiliser','fertilizer'],['prioritise','prioritize'],['socialise','socialize'],['civilisation','civilization'],['humour','humor'],['non-professional','nonprofessional']]){
    assert.ok(run('acceptedAnswer')(uk,us) && run('acceptedAnswer')(us,uk));
  }
  assert.equal(run("acceptedAnswer('socialism','socialize')"),false);
});
