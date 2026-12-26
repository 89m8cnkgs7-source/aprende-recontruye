import "@/kids-result.css";
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight } from "lucide-react";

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
        <div className="kids-next-adventure"><img src="/assets/kids/kids-explorer-pointing.png" alt="Explorador de APRENDE Kids" width={1024} height={1536} /><div className="kids-preview-adventure">¿Quieres descubrir cómo se forman las nubes? <ChevronRight aria-hidden="true" /></div></div>
      </div>
      <section className="kids-related" aria-label="Temas de ejemplo"><h2>También puedes explorar:</h2><div>{["El ciclo del agua", "¿Por qué calienta el Sol?", "¿A dónde va el agua de la lluvia?"].map((text) => <span className="kids-preview-topic" key={text}>{text}</span>)}</div></section>
    </article>
  </div></main>;
}
