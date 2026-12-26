import {readFileSync,writeFileSync} from 'node:fs';
const files=['src/routes/resultado.tsx','src/routes/vista-kids.tsx'];
const addition='import "@/kids-result-reference.css";';
const originals=files.map(path=>({path,text:readFileSync(path,'utf8')}));
for(const {path,text} of originals){if(!text.includes('import "@/kids-result.css";')){console.error('Unexpected source: '+path+'; nothing changed');process.exit(1)}}
for(const {path,text} of originals){if(text.includes(addition)){console.log('Already installed: '+path);continue}writeFileSync(path,text.replace('import "@/kids-result.css";','import "@/kids-result.css";\n'+addition),'utf8');console.log('Installed reference layout: '+path)}
