import { readFileSync, writeFileSync } from 'node:fs';

const path = 'src/routes/resultado.tsx';
const original = readFileSync(path, 'utf8');
if (original.includes('const displayQuestion=') || original.includes('const displayQuestion =')) {
  console.log('Result display correction already applied.');
  process.exit(0);
}
const replacements = [
  ['const {outcome,pdfFile,setPendingSearch,setQuery,setMode}=useAprendeSession();', 'const {outcome,pdfFile,query,mode,setPendingSearch,setQuery,setMode}=useAprendeSession();'],
  ['const title=outcome.result.titulo;', 'const title=mode==="buscar" && query.trim()?query.trim():outcome.result.titulo;'],
  ['},[outcome]);', '},[outcome,mode,query]);'],
  ['const result=outcome.result;', 'const result=outcome.result;\n  const displayQuestion=mode==="buscar" && query.trim()?query.trim():result.titulo.replace(/\\s+/g," ").trim().slice(0,110);'],
  ['<h1 className="kids-result-title">{result.titulo}</h1>', '<h1 className="kids-result-title">{displayQuestion}</h1>'],
  ['<TopicVisual title={result.titulo}', '<TopicVisual title={displayQuestion}'],
];
let updated=original;
for (const [from,to] of replacements) {
  const occurrences=updated.split(from).length-1;
  if(occurrences!==1) {
    console.error(`Aborted: expected one occurrence of ${from}, found ${occurrences}. No files changed.`);
    process.exit(1);
  }
  updated=updated.replace(from,to);
}
writeFileSync(path,updated,'utf8');
console.log('Updated question heading and illustration context; retained local image generation, PDF and full explanation.');
