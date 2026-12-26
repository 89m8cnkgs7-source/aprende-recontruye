import "@/kids-result-final.css";
import "@/kids-result-mobile-readable.css";
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/vista-kids")({
  head: () => ({ meta: [{ title: "Vista de prueba — APRENDE Kids" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: VistaKids,
});

const steps = [
  { title: "El Sol calienta el agua", body: "El Sol calienta mares, ríos y lagos. Parte del agua se convierte en vapor y sube al cielo." },
  { title: "El vapor forma nubes", body: "El vapor se enfría y se convierte en pequeñas gotas que se juntan y forman nubes." },
  { title: "Las gotas caen como lluvia", body: "Cuando las gotas crecen y pesan demasiado, caen a la Tierra en forma de lluvia." },
];

function VistaKids() {
  const [expanded,setExpanded]=useState(false);
  if (!import.meta.env.DEV) return <Navigate to="/" replace />;
  return <main className="kids-reading min-h-screen"><div className="kids-result-container">
    <header className="kids-reading-header">
      <Link to="/" aria-label="ATRÁS" className="kids-result-back"><ArrowLeft aria-hidden="true" /></Link>
      <span className="kids-brand"><span aria-hidden="true">📖</span> APRENDE <span className="kids-word"><i>K</i><i>i</i><i>d</i><i>s</i></span></span>
      <span className="kids-result-actions" aria-label="Vista de prueba sin acciones" />
    </header>
    <article className="kids-article" aria-label="Ejemplo local de diseño">
      <h1 className="kids-result-title">¿Por qué llueve?</h1>
      <div className="kids-reading-card">
        <p className="kids-opening">Llueve porque el agua de la Tierra se mueve en un ciclo.</p>
        <div className="kids-explanation-layout">
          <div className="kids-steps">{steps.map((step, index) => <section className="kids-result-block" key={step.title}>
            <h2 className="kids-section-title"><span className="kids-step-bubble" aria-hidden="true">{index + 1}</span>{step.title}</h2>
            <div className="kids-result-paragraphs"><p>{step.body}</p></div>
          </section>)}</div>
          <figure className="kids-topic-visual"><img src="/assets/kids/water-cycle.svg" alt="Ciclo del agua: sol, evaporación, nubes y lluvia" /></figure>
        </div>
        <button type="button" className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-violet-200 bg-violet-100 px-4 py-2 text-sm font-extrabold text-[#092e66] shadow-sm hover:bg-violet-200" aria-expanded={expanded} aria-controls="kids-full-explanation" onClick={()=>setExpanded(!expanded)}>{expanded?"Ocultar explicación completa":"Ver explicación completa"}<ChevronRight aria-hidden="true" className={`size-5 transition-transform ${expanded?"rotate-90":""}`}/></button>
        <div id="kids-full-explanation" hidden={!expanded} className="mt-5 border-t border-violet-200 pt-5">{expanded&&<section className="kids-result-block"><h2 className="kids-section-title">El ciclo del agua</h2><div className="kids-result-paragraphs"><p>El calor del Sol evapora parte del agua de la superficie. El vapor asciende y, cuando se enfría, se condensa en pequeñas gotas que forman las nubes.</p><p>Cuando las gotas se unen, crecen y pesan lo suficiente, caen como lluvia. El agua regresa a ríos, lagos y mares, y el ciclo puede comenzar de nuevo.</p></div></section>}</div>
        <div className="kids-next-adventure"><img src="/assets/kids/kids-explorer-pointing.png" alt="Explorador de APRENDE Kids" width={1024} height={1536} /><div className="kids-preview-adventure">¿Quieres descubrir cómo se forman las nubes? <ChevronRight aria-hidden="true" /></div></div>
      </div>
      <section className="kids-related" aria-label="Temas de ejemplo"><h2>También puedes explorar:</h2><div>{[{icon:"☁️",text:"El ciclo del agua"},{icon:"☀️",text:"¿Por qué calienta el Sol?"},{icon:"🌱",text:"¿A dónde va el agua de la lluvia?"}].map(({icon,text}) => <span className="kids-preview-topic" key={text}><span aria-hidden="true">{icon}</span> {text}</span>)}</div></section>
    </article>
  </div></main>;
}
