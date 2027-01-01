import "@/kids-result-final.css";
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight, Copy, Download, Check } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useAprendeSession } from "@/lib/aprende-session";
import { generateIllustration, isIllustrationConfigured } from "@/lib/kids-illustration.functions";
import { relatedTopics } from "@/lib/kids-topics";
import { deliverFile } from "@/lib/download";
import { pdfFileName } from "@/lib/reconstruction-pdf";
import { buildResultSummary, buildResultText } from "@/lib/result-text";

export const Route = createFileRoute("/resultado")({
  head: () => ({
    meta: [
      { title: "Aprende algo nuevo — APRENDE Kids" },
      { name: "description", content: "Explora explicaciones de APRENDE Kids." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Resultado,
});
type Emphasis = { texto: string; peso: "medium" | "semibold" | "bold" };
type Block = { nombre: string; contenido: string; tipo?: string; enfasis?: Emphasis[] | undefined };
function renderEmphasis(text: string, emphasis?: Emphasis[], toneOffset = 0): ReactNode {
  if (!emphasis?.length) return text;
  const matches = emphasis
    .flatMap((item) => {
      const positions: Array<{ start: number; end: number; item: Emphasis }> = [];
      let start = text.indexOf(item.texto);
      while (start >= 0 && item.texto.length) {
        positions.push({ start, end: start + item.texto.length, item });
        start = text.indexOf(item.texto, start + item.texto.length);
      }
      return positions;
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const [matchIndex, match] of matches.entries()) {
    if (match.start < cursor) continue;
    if (match.start > cursor) parts.push(text.slice(cursor, match.start));
    const weight =
      match.item.peso === "bold"
        ? "font-bold"
        : match.item.peso === "semibold"
          ? "font-semibold"
          : "font-medium";
    parts.push(
      <strong
        key={`${match.start}-${match.end}`}
        className={`kids-highlight ${weight}`}
        data-tone={(toneOffset + matchIndex) % 3}
      >
        {text.slice(match.start, match.end)}
      </strong>,
    );
    cursor = match.end;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts.length ? <>{parts}</> : text;
}
function brief(text: string) {
  const normalized = text.replace(/\s+/g, " ").trim();
  const sentence = normalized.match(/^.+?[.!?](?=\s|$)/);
  return sentence ? sentence[0] : normalized.slice(0, 180) + (normalized.length > 180 ? "…" : "");
}
function TopicVisual({ title, generated }: { title: string; generated: string | null }) {
  if (!generated) return null;
  return (
    <figure className="kids-topic-visual" aria-label={`Ilustración educativa: ${title}`}>
      <img src={generated} alt={`Dibujo educativo de ${title}`} loading="lazy" />
    </figure>
  );
}
function Resultado() {
  const { outcome, pdfFile, query, mode, setPendingSearch, setQuery, setMode, setPdfContext } =
    useAprendeSession();
  const navigate = Route.useNavigate();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [imageConfigured, setImageConfigured] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState<"yes" | "no" | null>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  useEffect(() => {
    let cancelled = false;
    void isIllustrationConfigured()
      .then((configured) => {
        if (!cancelled) setImageConfigured(configured);
      })
      .catch((cause) => {
        console.error("No se pudo comprobar la configuración de ilustraciones.", cause);
        if (!cancelled) setImageConfigured(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  useEffect(() => {
    let cancelled = false;
    setGeneratedImage(null);
    if (outcome && imageConfigured === true) {
      const title = mode === "buscar" && query.trim() ? query.trim() : outcome.result.titulo;
      const explanation = outcome.result.bloques
        .filter((b) => b.tipo !== "diagrama")
        .map((b) => b.contenido)
        .join(" ")
        .slice(0, 1200);
      if (explanation.trim())
        void generateIllustration({ data: { title, explanation } })
          .then((image) => {
            if (!cancelled) setGeneratedImage(image);
          })
          .catch((cause) => {
            console.error("No se pudo generar la ilustración.", cause);
          });
    }
    return () => {
      cancelled = true;
    };
  }, [outcome, mode, query, imageConfigured]);
  const displayQuestion = outcome
    ? mode === "buscar" && query.trim()
      ? query.trim()
      : outcome.result.titulo.replace(/\s+/g, " ").trim().slice(0, 110)
    : "";
  const firstNarrative = outcome?.result.bloques.find(
    (block) => block.tipo !== "diagrama" && block.contenido.trim(),
  );
  const opening = firstNarrative ? brief(firstNarrative.contenido) : "";
  useEffect(() => {
    if (outcome) setPdfContext({ displayQuestion, opening, generatedImage });
  }, [outcome, displayQuestion, opening, generatedImage, setPdfContext]);
  if (!outcome) return <Navigate to="/" replace />;
  const result = outcome.result;
  const topics = relatedTopics(result);
  const nextQuestion = topics[0] ?? result.titulo;
  const blocks: Block[] = result.bloques.filter((b) => b.contenido.trim());
  const narrative = blocks.filter((b) => b.tipo !== "diagrama");
  const summarySteps = buildResultSummary(result, opening);
  const copiedText = buildResultText({ displayQuestion, result, opening });
  function explore(question: string) {
    setMode("buscar");
    setQuery(question);
    setPendingSearch(question);
    void navigate({ to: "/" });
  }
  async function copyResult() {
    try {
      await navigator.clipboard.writeText(copiedText);
      setError(null);
      setCopied(true);
    } catch {
      setError("No se pudo copiar. Selecciona el texto y cópialo a mano.");
    }
  }
  return (
    <main className="kids-reading min-h-screen">
      <div className="kids-result-container">
        <header className="kids-reading-header">
          <Link to="/" aria-label="ATRÁS" className="kids-result-back" title="ATRÁS">
            <ArrowLeft aria-hidden="true" />
          </Link>
          <span className="kids-brand">
            <span aria-hidden="true">📖</span> APRENDE{" "}
            <span className="kids-word">
              <i>K</i>
              <i>i</i>
              <i>d</i>
              <i>s</i>
            </span>
          </span>
          <div className="kids-result-actions">
            <button
              type="button"
              onClick={copyResult}
              aria-label={copied ? "Copiado" : "Copiar explicación"}
              title={copied ? "Copiado" : "Copiar"}
            >
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            </button>
            <button
              type="button"
              aria-label="Descargar PDF"
              title={pdfFile.status === "preparing" ? "Preparando PDF..." : "Descargar PDF"}
              disabled={pdfFile.status !== "ready"}
              aria-busy={pdfFile.status === "preparing"}
              onClick={() => {
                if (pdfFile.status === "ready")
                  void deliverFile(pdfFile.blob, pdfFileName(result.titulo));
              }}
            >
              <Download aria-hidden="true" />
            </button>
          </div>
        </header>
        <article aria-label="Reconstrucción" className="kids-article">
          <h1 className="kids-result-title">{displayQuestion}</h1>
          {copied && (
            <p role="status" className="kids-result-notice">
              ¡Copiado!
            </p>
          )}
          {error && (
            <p role="alert" className="kids-result-notice">
              {error}
            </p>
          )}
          {pdfFile.status === "failed" && (
            <p role="status" className="kids-result-notice">
              No se pudo preparar el PDF. Usa Copiar para llevarte el resultado.
            </p>
          )}
          {outcome.truncated && (
            <p role="status" className="kids-result-notice">
              El contenido era muy largo: se reconstruyó solo la primera parte.
            </p>
          )}
          <div className="kids-reading-card">
            {opening && (
              <p className="kids-opening">{renderEmphasis(opening, narrative[0]?.enfasis)}</p>
            )}
            <div
              className={`kids-explanation-layout ${generatedImage ? "has-illustration" : "no-illustration"}`}
            >
              <div className="kids-steps">
                {summarySteps.map((step, index) => (
                  <section className="kids-result-block" key={index}>
                    <h2 className="kids-section-title">
                      <span className="kids-step-bubble" aria-hidden="true">
                        {index + 1}
                      </span>
                      {step.title}
                    </h2>
                    <div className="kids-result-paragraphs">
                      {step.paragraphs.map((paragraph, i) => (
                        <p key={i}>
                          {renderEmphasis(paragraph, step.paragraphEmphasis?.[i], index + i)}
                        </p>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
              <TopicVisual title={displayQuestion} generated={generatedImage} />
            </div>
            {blocks.some((b) => b.tipo === "diagrama") && (
              <p className="my-3 text-sm font-bold text-foreground">
                El diagrama original está en la explicación completa.
              </p>
            )}
            <button
              type="button"
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-accent px-4 py-2 text-sm font-extrabold text-foreground shadow-sm hover:bg-accent/90"
              aria-expanded={expanded}
              aria-controls="kids-full-explanation"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? "Ocultar explicación completa" : "Ver explicación completa"}
              <ChevronRight
                aria-hidden="true"
                className={`size-5 transition-transform ${expanded ? "rotate-90" : ""}`}
              />
            </button>
            <div
              id="kids-full-explanation"
              hidden={!expanded}
              className="mt-5 border-t border-border pt-5"
            >
              {expanded &&
                blocks.map((block, index) => (
                  <section className="kids-result-block" key={`${index}-${block.nombre}`}>
                    {block.nombre.trim() && <h2 className="kids-section-title">{block.nombre}</h2>}
                    {block.tipo === "diagrama" ? (
                      <pre className="kids-result-diagram" tabIndex={0}>
                        {block.contenido}
                      </pre>
                    ) : (
                      <div className="kids-result-paragraphs">
                        {block.contenido
                          .trim()
                          .split(/\n\s*\n/)
                          .filter(Boolean)
                          .map((p, i) => (
                            <p key={i}>{renderEmphasis(p, block.enfasis)}</p>
                          ))}
                      </div>
                    )}
                  </section>
                ))}
            </div>
            <section
              className="kids-feedback mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent/40 px-4 py-3 text-sm text-foreground"
              aria-label="Valorar la explicación"
            >
              <p>¿Te ayudó esta explicación?</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="rounded-full border border-border bg-background px-4 py-2 font-semibold hover:bg-accent"
                  onClick={() => setFeedback("yes")}
                >
                  Sí
                </button>
                <button
                  type="button"
                  className="rounded-full border border-border bg-background px-4 py-2 font-semibold hover:bg-accent"
                  onClick={() => setFeedback("no")}
                >
                  No
                </button>
              </div>
              <p role="status" aria-live="polite" className="basis-full text-xs">
                {feedback && "Gracias por tu respuesta."}
              </p>
            </section>
            <div className="kids-next-adventure">
              <img
                src="/assets/kids/kids-explorer-pointing.webp"
                alt="Tu compañero explorador"
                width={1024}
                height={1536}
                loading="lazy"
              />
              <button type="button" onClick={() => explore(nextQuestion)}>
                <span>
                  ¿Seguimos explorando? <strong>{nextQuestion}</strong>
                </span>
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          </div>
          <section className="kids-related" aria-label="También puedes explorar">
            <h2>También puedes explorar:</h2>
            <div>
              {topics.map((question, i) => (
                <button type="button" key={question} onClick={() => explore(question)}>
                  <span aria-hidden="true">{["☁️", "☀️", "🌱"][i % 3]}</span>
                  {question}
                </button>
              ))}
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}
