import { readFileSync, writeFileSync } from 'node:fs';
const file = 'src/routes/resultado.tsx';
const source = readFileSync(file, 'utf8');
const before = '/lluv|ciclo del agua|precipitaci|evaporaci/';
const after = '/lluev|llov|lluv|ciclo del agua|precipitaci|evaporaci/';
if (!source.includes(before)) {
  throw new Error('Unexpected topic selector. No file changed.');
}
if (source.split(before).length !== 2 || !source.includes('water-cycle.svg')) {
  throw new Error('Unexpected result component. No file changed.');
}
writeFileSync(file, source.replace(before, after), 'utf8');
console.log('Rain visual selector fixed: llueve, llover, lluvia.');
