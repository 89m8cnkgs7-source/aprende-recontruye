import {readFileSync,writeFileSync} from 'node:fs';
const path='src/kids-result-reference.css';
const text=readFileSync(path,'utf8');
const marker='/* Left-aligned compact explanation button */';
if(text.includes(marker)){console.log('Button alignment already applied.');process.exit(0)}
if(!text.includes('/* Compact full explanation control */')){console.error('Apply compact-kids-full-button.mjs first; no changes made.');process.exit(1)}
writeFileSync(path,text+'\n'+marker+'\n.kids-reading .kids-reading-card > button[aria-controls="kids-full-explanation"]{margin-left:0!important;margin-right:auto!important;display:flex!important;justify-content:center!important}\n','utf8');
console.log('Compact explanation button aligned to left.');
