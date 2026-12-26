import {readFileSync,writeFileSync} from 'node:fs';
const path='src/kids-result-reference.css';
const original=readFileSync(path,'utf8');
const marker='/* Compact full explanation control */';
if(original.includes(marker)){console.log('Compact button already installed.');process.exit(0)}
const css=`\n${marker}\n.kids-reading .kids-reading-card > button[aria-controls="kids-full-explanation"]{min-height:30px!important;width:min(100%,420px)!important;margin:12px auto 8px!important;padding:5px 14px!important;font-size:12px!important;line-height:1.25!important;border-radius:999px!important;box-shadow:none!important}\n.kids-reading .kids-reading-card > button[aria-controls="kids-full-explanation"] svg{width:14px!important;height:14px!important}\n@media(max-width:699px){.kids-reading .kids-reading-card > button[aria-controls="kids-full-explanation"]{min-height:28px!important;font-size:11px!important;padding:4px 10px!important}}\n`;
writeFileSync(path,original+css,'utf8');
console.log('Full explanation button made smaller in preview and result; toggle behavior unchanged.');
