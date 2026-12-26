import { readFileSync, writeFileSync } from 'node:fs';
const file = 'src/routes/resultado.tsx';
const original = readFileSync(file, 'utf8');
const changes = [
  ['import { useAprendeSession } from "@/lib/aprende-session";', 'import { useAprendeSession } from "@/lib/aprende-session";\nimport { generateIllustration } from "@/lib/kids-illustration.functions";'],
  ['function TopicVisual({title,steps}:{title:string;steps:string[]}) {', 'function TopicVisual({title,steps,generated}:{title:string;steps:string[];generated:string|null}) {'],
  ['    {visual.kind==="rain"?<img', '    {generated?<img src={generated} alt={`Ilustración educativa sobre ${title}`} loading="lazy"/>:visual.kind==="rain"?<img'],
  ['  const [expanded,setExpanded]=useState(false);', '  const [expanded,setExpanded]=useState(false);\n  const [generatedImage,setGeneratedImage]=useState<string|null>(null);'],
  ['  if(!outcome)return <Navigate to="/" replace />;', '  useEffect(()=>{\n    let cancelled=false;\n    setGeneratedImage(null);\n    if(outcome){\n      const title=outcome.result.titulo;\n      const explanation=outcome.result.bloques.filter(b=>b.tipo!=="diagrama").map(b=>b.contenido).join(" ").slice(0,1200);\n      if(explanation.trim()) void generateIllustration({data:{title,explanation}}).then(image=>{if(!cancelled)setGeneratedImage(image);}).catch(()=>{});\n    }\n    return()=>{cancelled=true;};\n  },[outcome]);\n  if(!outcome)return <Navigate to="/" replace />;'],
  ['<TopicVisual title={result.titulo} steps={groups.map((group,i)=>group[0]?.nombre.trim()||`Paso ${i+1}`)}/>', '<TopicVisual title={result.titulo} generated={generatedImage} steps={groups.map((group,i)=>group[0]?.nombre.trim()||`Paso ${i+1}`)}/>'],
  ['/lluv|ciclo del agua|precipitaci|evaporaci/', '/lluev|llov|lluv|ciclo del agua|precipitaci|evaporaci/'],
];
let updated=original;
for (const [from,to] of changes) {
  if (updated.split(from).length!==2) throw new Error(`Unexpected route structure: ${from.slice(0,50)}. No file changed.`);
  updated=updated.replace(from,to);
}
writeFileSync(file,updated,'utf8');
console.log('Illustration component connected. Image generation stays disabled until KIDS_IMAGE_MODEL is configured.');
