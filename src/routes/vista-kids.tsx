import "@/kids-result-final.css";
import "@/kids-preview-fit.css";
import "@/kids-explorer-bubble.css";
import "@/kids-explorer-cta.css";
import { KidsBookIcon } from "@/components/kids-book-icon";
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/vista-kids")({
  head: () => ({
    meta: [
      { title: "Vista de prueba — APRENDE Kids" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: VistaKids,
});
const examples = [
  {
    question: "¿Por qué llueve?",
    opening: "Llueve porque el agua de la Tierra se mueve en un ciclo.",
    steps: [
      {
        title: "El Sol calienta el agua",
        body: "El Sol calienta mares, ríos y lagos. Parte del agua se convierte en vapor y sube al cielo.",
      },
      {
        title: "El vapor forma nubes",
        body: "El vapor se enfría y se convierte en pequeñas gotas que se juntan y forman nubes.",
      },
      {
        title: "Las gotas caen como lluvia",
        body: "Cuando las gotas crecen y pesan demasiado, caen a la Tierra en forma de lluvia.",
      },
    ],
    full: "El calor del Sol evapora parte del agua de la superficie. El vapor asciende y, cuando se enfría, se condensa en pequeñas gotas que forman las nubes. Cuando las gotas se unen, crecen y pesan lo suficiente, caen como lluvia. El agua regresa a ríos, lagos y mares.",
    image: "/assets/kids/water-cycle.svg",
  },
  {
    question: "¿Cómo se forman las nubes?",
    opening: "Las nubes se forman cuando el vapor de agua se enfría y se condensa.",
    steps: [
      {
        title: "El agua se evapora",
        body: "El calor hace que parte del agua líquida pase al aire como vapor invisible.",
      },
      {
        title: "El aire húmedo asciende",
        body: "Al subir, el aire suele enfriarse y puede contener menos vapor de agua.",
      },
      {
        title: "Aparecen pequeñas gotas",
        body: "El vapor se condensa sobre partículas diminutas y forma gotas o cristales de hielo que vemos como nubes.",
      },
    ],
    full: "Las nubes están formadas por muchas gotas diminutas de agua o cristales de hielo suspendidos en el aire. No son vapor de agua visible.",
    image: null,
  },
  {
    question: "¿Por qué calienta el Sol?",
    opening: "El Sol nos calienta porque envía energía que llega a la Tierra como radiación.",
    steps: [
      {
        title: "El Sol produce energía",
        body: "En su interior, reacciones nucleares liberan grandes cantidades de energía.",
      },
      {
        title: "La luz viaja por el espacio",
        body: "Una parte de esa energía llega a nuestro planeta en forma de luz y otras radiaciones.",
      },
      {
        title: "La superficie absorbe energía",
        body: "El suelo, el agua y otros materiales absorben parte de la radiación y se calientan.",
      },
    ],
    full: "La temperatura que sentimos depende también de las nubes, la hora del día, la estación y el lugar donde estamos.",
    image: null,
  },
  {
    question: "¿A dónde va el agua de la lluvia?",
    opening:
      "El agua de lluvia sigue distintos caminos y continúa formando parte del ciclo del agua.",
    steps: [
      {
        title: "Parte corre por la superficie",
        body: "El agua puede llegar a arroyos, ríos, lagos y finalmente al mar.",
      },
      {
        title: "Parte entra en el suelo",
        body: "Una porción se infiltra y puede alimentar reservas de agua subterránea.",
      },
      {
        title: "Parte regresa al aire",
        body: "El agua se evapora y las plantas también liberan vapor a la atmósfera.",
      },
    ],
    full: "El camino depende del tipo de suelo, la vegetación, la pendiente y la intensidad de la lluvia.",
    image: null,
  },
] as const;
const topicIcons = ["🌧️", "☁️", "☀️", "🌱"] as const;
function VistaKids() {
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState(0);
  if (!import.meta.env.DEV) return <Navigate to="/" replace />;
  const example = examples[selected] ?? examples[0]!;
  const related = examples
    .map((topic, index) => ({ index, topic, icon: topicIcons[index] }))
    .filter((item) => item.index !== selected)
    .slice(0, 3);
  function choose(index: number) {
    setSelected(index);
    setExpanded(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  return (
    <main
      className={`kids-reading min-h-screen ${expanded ? "kids-preview-expanded" : "kids-preview-collapsed"}`}
    >
      <div className="kids-result-container">
        <header className="kids-reading-header">
          <Link to="/" aria-label="ATRÁS" className="kids-result-back">
            <ArrowLeft aria-hidden="true" />
          </Link>
          <span className="kids-brand">
            <KidsBookIcon /> APRENDE{" "}
            <span className="kids-word">
              <i>K</i>
              <i>i</i>
              <i>d</i>
              <i>s</i>
            </span>
          </span>
          <span className="kids-result-actions" />
        </header>
        <article
          className="kids-article"
          aria-label="Ejemplo educativo preparado, sin generación de IA"
        >
          <h1 className="kids-result-title">{example.question}</h1>
          <div className="kids-reading-card">
            <p className="kids-opening">{example.opening}</p>
            <div className="kids-explanation-layout">
              <div className="kids-steps">
                {example.steps.map((step, index) => (
                  <section className="kids-result-block" key={step.title}>
                    <h2 className="kids-section-title">
                      <span className="kids-step-bubble" aria-hidden="true">
                        {index + 1}
                      </span>
                      {step.title}
                    </h2>
                    <div className="kids-result-paragraphs">
                      <p>{step.body}</p>
                    </div>
                  </section>
                ))}
              </div>
              {example.image ? (
                <figure className="kids-topic-visual">
                  <img src={example.image} alt="Ciclo del agua: evaporación, nubes y lluvia" />
                </figure>
              ) : (
                <p className="kids-image-pending">Este ejemplo no tiene ilustración preparada.</p>
              )}
            </div>
            <div
              id="kids-full-explanation"
              hidden={!expanded}
              className="mt-5 border-t border-violet-200 pt-5"
            >
              {expanded && (
                <section className="kids-result-block">
                  <h2 className="kids-section-title">Para comprender mejor</h2>
                  <div className="kids-result-paragraphs">
                    <p>{example.full}</p>
                  </div>
                </section>
              )}
            </div>
            <div className="kids-next-adventure">
              <img
                src="/assets/kids/kids-explorer-pointing.webp"
                alt="Explorador de APRENDE Kids"
                width={1024}
                height={1536}
              />
              <button
                type="button"
                className="kids-preview-adventure"
                aria-expanded={expanded}
                aria-controls="kids-full-explanation"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? "Ocultar explicación completa" : "Ver explicación completa"}
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          </div>
          <section className="kids-related" aria-label="Temas de ejemplo">
            <h2>También puedes explorar:</h2>
            <div>
              {related.map((item) => (
                <button
                  type="button"
                  className="kids-preview-topic"
                  key={item.index}
                  onClick={() => choose(item.index)}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  {item.topic.question}
                </button>
              ))}
            </div>
          </section>
          <p className="kids-result-notice" role="note">
            Vista local con ejemplos preparados. No genera respuestas ni imágenes mediante IA.
          </p>
        </article>
      </div>
    </main>
  );
}
