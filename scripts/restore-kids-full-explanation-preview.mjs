import {readFileSync,writeFileSync} from 'node:fs';
const path='src/routes/vista-kids.tsx';
const original=readFileSync(path,'utf8');
if(original.includes('id="kids-full-explanation"')){console.log('Full explanation already present.');process.exit(0)}
const changes=[
 ['import { ArrowLeft, ChevronRight } from "lucide-react";', 'import { ArrowLeft, ChevronRight } from "lucide-react";\nimport { useState } from "react";'],
 ['function VistaKids() {', 'function VistaKids() {\n  const [expanded,setExpanded]=useState(false);'],
 ['        <div className="kids-next-adventure">', '        <button type="button" className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-violet-200 bg-violet-100 px-4 py-2 text-sm font-extrabold text-[#092e66] shadow-sm hover:bg-violet-200" aria-expanded={expanded} aria-controls="kids-full-explanation" onClick={()=>setExpanded(!expanded)}>{expanded?"Ocultar explicación completa":"Ver explicación completa"}<ChevronRight aria-hidden="true" className={`size-5 transition-transform ${expanded?"rotate-90":""}`}/></button>\n        <div id="kids-full-explanation" hidden={!expanded} className="mt-5 border-t border-violet-200 pt-5">{expanded&&<section className="kids-result-block"><h2 className="kids-section-title">El ciclo del agua</h2><div className="kids-result-paragraphs"><p>El calor del Sol evapora parte del agua de la superficie. El vapor asciende y, cuando se enfría, se condensa en pequeñas gotas que forman las nubes.</p><p>Cuando las gotas se unen, crecen y pesan lo suficiente, caen como lluvia. El agua regresa a ríos, lagos y mares, y el ciclo puede comenzar de nuevo.</p></div></section>}</div>\n        <div className="kids-next-adventure">']
];
let next=original;
for(const [before,after] of changes){if(next.split(before).length!==2){console.error('Unexpected preview source; no changes written: '+before);process.exit(1)}next=next.replace(before,after)}
writeFileSync(path,next,'utf8');
console.log('Restored full explanation button in offline preview; real result button unchanged.');
