const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const context = vm.createContext({window: {addEventListener() {}}});
vm.runInContext(scripts.at(-1)[1], context);
const run = expression => vm.runInContext(expression, context);
const plain = value => JSON.parse(JSON.stringify(value));

assert.deepEqual(plain(run("syllabify('alcohol')")), ['al', 'cohol']);
const suave = plain(run("analyzeLine('süave')"));
assert.deepEqual(suave.sylData.map(s => s.text), ['sü', 'a', 've']);
assert.deepEqual(suave.tonicMap, [false, true, false]);
const poeta = plain(run("analyzeLine('poeta')"));
assert.equal(poeta.count, 3);
assert(poeta.alternativeScansions.some(a => a.division === 'poe-ta' && a.count === 2));
assert.equal(poeta.requiresDisambiguation, true);
assert.equal(run("cleanPoemText('la casa || la luna')"), 'la casa ‖ la luna');
const compound = plain(run("analyzeLine('la casa || la luna duerme tranquila')"));
assert.equal(compound.isCompound, true);
assert.deepEqual(compound.hemistichs.map(h => h.count), [3, 8]);
assert.equal(compound.count, 11);
const automatic = plain(run("analyzeLine('En una catedral una campana había')"));
assert.equal(automatic.isCompound, false);
const sevenSeven=automatic.cesuraCandidates.find(c=>c.left.count===7&&c.right.count===7);
assert(sevenSeven);
assert.equal(sevenSeven.left.adjustment, 1);
assert.equal(sevenSeven.count, 14);
assert.equal(automatic.requiresDisambiguation, true);
for (const [line, left, right] of [
  ['la luna tranquila la noche callada', 6, 6],
  ['la luna brilla sola la noche duerme', 7, 5],
]) {
  const result=plain(run(`analyzeLine(${JSON.stringify(line)})`));
  const candidate=result.cesuraCandidates.find(c=>c.left.count===left&&c.right.count===right);
  assert(candidate, line);
  assert.equal(candidate.count, left+right);
  assert.equal(result.isCompound, false);
  assert.equal(result.requiresDisambiguation, true);
}
assert.deepEqual(plain(run("analyzeLine('La luna duerme tranquila').cesuraCandidates")), []);
const withCesura=plain(run("analyzeLine(cleanPoemText('la casa || la luna duerme tranquila'))"));
assert.deepEqual(withCesura.hemistichs.map(h=>h.count), [3,8]);
assert.deepEqual(withCesura.cesuraCandidates, []);


for (const [verse, count] of [['una casa', 4], ['una canción', 5], ['una música', 4], ['vida eterna', 4], ['vida. eterna', 5], ['La luna duerme tranquila', 8]]) {
  assert.equal(run(`analyzeLine(${JSON.stringify(verse)}).count`), count, verse);
}
assert.deepEqual(plain(run("syllabify('pingüino')")), ['pin', 'güi', 'no']);
assert.deepEqual(plain(run("applyDieresis(syllabify('pingüino')).marks")), []);
const target={};
context.document={getElementById:()=>target};
run("const sample=analyzeLine('la luna tranquila la noche callada'); assignRhymes([sample]); renderPrimaryScan([sample], 'test')");
assert.match(target.innerHTML, /Cesura posible/);
assert.match(target.innerHTML, /6\+6 = 12 sílabas/);
run("const dia=analyzeLine('süave'); assignRhymes([dia]); renderPrimaryScan([dia], 'test')");
assert.match(target.innerHTML, /Criterio de sinalefa: normativa/);
assert.match(target.innerHTML, /diéresis poética marcada/);
assert.doesNotMatch(target.innerHTML, /Lectura propuesta: normativa/);
run("const gui=analyzeLine('pingüino'); assignRhymes([gui]); renderPrimaryScan([gui], 'test')");
assert.doesNotMatch(target.innerHTML, /diéresis poética marcada/);

function hasSinalefa(line) {
  return plain(run(`applySinalefa(tokenize(${JSON.stringify(line)}))`)).some(item => item.sinalefa);
}
for (const line of ['luna muy', 'luna buey', 'rey muy', 'vida casa']) {
  assert.equal(hasSinalefa(line), false, line);
}
for (const line of ['vida eterna', 'vida hermosa', 'vida hielo', 'vida y', 'rey amado', 'y amar']) {
  assert.equal(hasSinalefa(line), true, line);
}
const explicitMuy=plain(run("analyzeLine(cleanPoemText('la luna muy tranquila || la noche duerme'))"));
assert.deepEqual(explicitMuy.hemistichs.map(part=>part.count), [7,5]);
assert.equal(explicitMuy.count, 12);
const automaticMuy=plain(run("analyzeLine('la luna muy tranquila la noche duerme')"));
assert(automaticMuy.cesuraCandidates.some(candidate=>
  candidate.left.text==='la luna muy tranquila' && candidate.left.count===7 &&
  candidate.right.text==='la noche duerme' && candidate.right.count===5
));
assert.equal(automaticMuy.isCompound, false);
assert.equal(automaticMuy.requiresDisambiguation, true);
console.log('Pruebas métricas de regresión superadas.');
