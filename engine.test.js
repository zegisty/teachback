/* Run: node engine.test.js */
const assert = require('assert');
const e = require('./engine.js');

const notes = [
  'Photosynthesis is the process by which green plants convert light energy into chemical energy stored in glucose.',
  'Chlorophyll is the green pigment in chloroplasts that absorbs mainly blue and red light.',
  'ATP is the energy currency produced during the light-dependent reactions.',
  'The Calvin cycle is the set of reactions in the stroma that fixes carbon dioxide into organic molecules.',
  'Stomata are pores on the leaf surface that regulate gas exchange and water loss.',
  'Photorespiration is a wasteful process in which Rubisco binds oxygen instead of carbon dioxide.'
].join('\n');

const partial = e.analyze(notes,
  'Photosynthesis is how plants make food. Chlorophyll catches sunlight and somehow the plant makes glucose. ' +
  'The Calvin cycle builds sugar and stomata let gases in and out. Plants always do this in the light.');
assert(partial.covered.some(c => /chlorophyll/i.test(c.term)), 'chlorophyll covered');
assert(partial.missing.some(c => /ATP/.test(c.term)), 'ATP missing');
assert(partial.missing.some(c => /photorespiration/i.test(c.term)), 'photorespiration missing');
assert(partial.score > 0 && partial.score < 85, 'partial score in range: ' + partial.score);
assert(partial.flags.some(f => f.type === 'vague'), 'vague flag for "somehow"');
assert(partial.flags.some(f => f.type === 'absolute'), 'absolute flag for "always"');
assert(partial.questions.length >= 2, 'questions generated from gaps');
assert(partial.scaffold.length >= 2, 'scaffold generated');

const full = e.analyze(notes, notes + ' In my own words, all of the above, explained fully and carefully at length.');
assert.strictEqual(full.coverage, 100, 'full coverage');
assert(full.score >= 85, 'full score high: ' + full.score);

const empty = e.analyze(notes, 'I do not know this topic at all.');
assert.strictEqual(empty.score, 0, 'empty explanation scores 0');

const neg = e.analyze(notes,
  'Photosynthesis makes glucose. Chlorophyll is not involved in absorbing light at all, and stomata never close. ' +
  'ATP carries energy and the Calvin cycle fixes carbon dioxide in the stroma of the chloroplast every day.');
assert(neg.flags.some(f => f.type === 'check'), 'negation near concept flagged');

console.log('engine.test.js: all checks passed');
