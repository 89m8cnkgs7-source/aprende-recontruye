import {readFileSync,writeFileSync} from 'node:fs';
const path='src/kids-result-reference.css';
const original=readFileSync(path,'utf8');
const marker='/* Final reference visual refinement */';
if(original.includes(marker)){console.log('Reference refinement already applied.');process.exit(0)}
if(!original.includes('.kids-reading .kids-explanation-layout')){console.error('Unexpected CSS; no changes made.');process.exit(1)}
const rules=`\n${marker}\n.kids-reading .kids-reading-card{box-shadow:0 14px 28px #092c7840}\n.kids-reading .kids-topic-visual{background:#36aaf2;box-shadow:0 5px 14px #17578b24}\n.kids-reading .kids-next-adventure button,.kids-reading .kids-preview-adventure{background:linear-gradient(110deg,#e0e8ff 0%,#dcd9ff 55%,#e9d5ff 100%);border-color:#fff;box-shadow:0 8px 20px #887ac347}\n.kids-reading .kids-related button,.kids-reading .kids-preview-topic{background:linear-gradient(160deg,#fff,#f0ecff);box-shadow:0 5px 12px #254b8a2e}\n.kids-reading .kids-opening{letter-spacing:-.025em}\n.kids-reading .kids-section-title{letter-spacing:-.015em}\n@media(max-width:699px){.kids-reading .kids-result-title{margin-top:8px;margin-bottom:15px}.kids-reading .kids-topic-visual img{aspect-ratio:4/5}.kids-reading .kids-next-adventure button,.kids-reading .kids-preview-adventure{box-shadow:0 4px 12px #887ac347}}\n`;
writeFileSync(path,original+rules,'utf8');
console.log('Reference styling refined; no changes to engine, PDF or home.');
