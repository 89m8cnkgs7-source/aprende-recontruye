import {readFileSync,writeFileSync} from 'node:fs';
const routePath='src/routes/resultado.tsx';
const serverPath='src/lib/kids-illustration.server.ts';
const cssPath='src/kids-result-final.css';
const route=readFileSync(routePath,'utf8');
const server=readFileSync(serverPath,'utf8');
const css=readFileSync(cssPath,'utf8');
const marker='/* Kids generated 2D illustration state */';
if(css.includes(marker)){console.log('2D visual update already applied.');process.exit(0)}
const begin=route.indexOf('function TopicVisual(');
const end=route.indexOf('function Resultado()',begin);
const oldPrompt='in a polished, colorful 3D cartoon diorama, gentle soft light, rounded forms, bright blue sky, premium children\'s educational book style';
if(begin<0||end<=begin||!route.slice(begin,end).includes('water-cycle.svg')||!route.includes('generateIllustration')||!server.includes(oldPrompt)||!route.includes('steps={groups.map(')){
  console.error('Unexpected source version. No files changed.');process.exit(1);
}
const visual=`function TopicVisual({title,generated}:{title:string;generated:string|null}) {
  return <figure className="kids-topic-visual" aria-label={\`Ilustración educativa: \${title}\`}>
    {generated ? <img src={generated} alt={\`Dibujo educativo de \${title}\`} loading="lazy" /> :
      <div className="kids-image-pending" role="status">Ilustración no disponible por ahora</div>}
  </figure>;
}
`;
let next=route.slice(0,begin)+visual+route.slice(end);
next=next.replace(/ generated=\{generatedImage\} steps=\{groups\.map\([\s\S]*?\)\}\/>/,' generated={generatedImage}/>');
if(next.includes('steps={groups.map(')){console.error('Could not update TopicVisual call; no files changed.');process.exit(1)}
const nextServer=server.replace(oldPrompt,'as a clear, polished 2D educational drawing with simple colorful shapes, readable objects and arrows only when helpful');
const nextCss=css+'\n'+marker+'\n.kids-reading .kids-image-pending{display:grid;place-items:center;min-height:180px;aspect-ratio:4/5;padding:16px;background:linear-gradient(145deg,#edf9ff,#eeeaff);color:#184777;font-size:15px;font-weight:800;text-align:center}\n';
writeFileSync(routePath,next,'utf8');
writeFileSync(serverPath,nextServer,'utf8');
writeFileSync(cssPath,nextCss,'utf8');
console.log('Dynamic 2D illustrations configured. Fixed rain SVG removed from real results. Paid generation remains disabled unless KIDS_IMAGE_MODEL is configured.');
