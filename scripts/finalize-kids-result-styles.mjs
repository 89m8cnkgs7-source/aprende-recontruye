import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
const base='src/kids-result.css';
const extra='src/kids-result-reference.css';
const target='src/kids-result-final.css';
const routes=['src/routes/resultado.tsx','src/routes/vista-kids.tsx'];
const old=['import "@/kids-result.css";','import "@/kids-result-reference.css";'];
const nextImport='import "@/kids-result-final.css";';
const sources=routes.map(path=>({path,text:readFileSync(path,'utf8')}));
if(sources.every(item=>item.text.includes(nextImport))){console.log('Already consolidated.');process.exit(0)}
if(existsSync(target)||sources.some(item=>!old.every(line=>item.text.includes(line))||item.text.includes(nextImport))){console.error('Unexpected imports or target; no changes made.');process.exit(1)}
const a=readFileSync(base,'utf8'),b=readFileSync(extra,'utf8');
const backup='src/kids-result-backup';
mkdirSync(backup,{recursive:true});
writeFileSync(backup+'/kids-result.css',a);
writeFileSync(backup+'/kids-result-reference.css',b);
for(const item of sources)writeFileSync(backup+'/'+item.path.split('/').at(-1),item.text);
writeFileSync(target,'/* Single Kids result stylesheet. Original files backed up locally. */\n'+a+'\n/* Reference rules in existing cascade order */\n'+b);
for(const item of sources){let text=item.text;for(const line of old)text=text.replace(line+'\n','');writeFileSync(item.path,nextImport+'\n'+text)}
console.log('Single result stylesheet installed; local backups preserved. No changes to home, engine or PDF.');
