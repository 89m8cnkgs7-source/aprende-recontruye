import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight, Copy, Download, Check } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useAprendeSession } from "@/lib/aprende-session";
import explorer from "@/assets/kids-explorer.asset.json";
import { relatedTopics } from "@/lib/kids-topics";
import { deliverFile } from "@/lib/download";
import { pdfFileName } from "@/lib/reconstruction-pdf";

export const Route = createFileRoute("/resultado")({
  head: () => ({ meta: [
    { title: "Aprende algo nuevo — APRENDE Kids" },
    { name: "description", content: "Explora explicaciones de APRENDE Kids." },
    { name: "robots", content: "noindex" },
  ] }),
  component: Resultado,
});

type Emphasis = { texto: string; peso: "medium" | "semibold" | "bold" };
function renderEmphasis(text: string, emphasis?: Emphasis[]): ReactNode {
  if (!emphasis?.length) return text;
  const matches = emphasis.flatMap((item) => {
    const positions: Array<{ start: number; end: number; item: Emphasis }> = [];
    let start = text.indexOf(item.texto);
    while (start >= 0 && item.texto.length) {
      positions.push({ start, end: start + item.texto.length, item });
      start = text.indexOf(item.texto, start + item.texto.length);
    }
    return positions;
  }).sort((a, b) => a.start - b.start || b.end - a.end);
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const match of matches) {
    if (match.start < cursor) continue;
    if (match.start > cursor) parts.push(text.slice(cursor, match.start));
    const weight = match.item.peso === "bold" ? "font-bold" : match.item.peso === "semibold" ? "font-semibold" : "font-medium";
    parts.push(<strong key={`${match.start}-${match.end}`} className={`kids-highlight ${weight}`}>{text.slice(match.start, match.end)}</strong>);
    cursor = match.end;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts.length ? <>{parts}</> : text;
}

function Resultado() {
  const { outcome, pdfFile, setPendingSearch, setQuery, setMode } = useAprendeSession();
  const navigate = Route.useNavigate();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { window.scrollTo({ top: 0 }); }, []);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  if (!outcome) return <Navigate to="/" replace />;
  const result = outcome.result;
  const topics = relatedTopics(result);
  const nextQuestion = topics[0] ?? result.titulo;
  function explore(question: string) {
    setMode("buscar"); setQuery(question); setPendingSearch(question);
    void navigate({ to: "/" });
  }
  async function copyResult() {
    try {
      await navigator.clipboard.writeText([result.titulo, ...result.bloques.map((b) => `${b.nombre}\n${b.contenido}`.trim())].join("\n\n"));
      setError(null); setCopied(true);
    } catch { setError("No se pudo copiar. Selecciona el texto y cópialo a mano."); }
  }
  let step = 0;
  return (
    <main className="kids-reading min-h-screen">
      <div className="kids-result-container">
        <header className="kids-reading-header">
          <Link to="/" aria-label="ATRÁS" className="kids-result-back" title="ATRÁS"><ArrowLeft aria-hidden="true" /></Link>
          <span className="kids-brand"><span aria-hidden="true">📖</span> APRENDE <span className="kids-word"><i>K</i><i>i</i><i>d</i><i>s</i></span></span>
          <div className="kids-result-actions">
            <button type="button" onClick={copyResult} aria-label={copied ? "Copiado" : "Copiar explicación"} title={copied ? "Copiado" : "Copiar"}>{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}</button>
            <button type="button" aria-label="Descargar PDF" title={pdfFile.status === "preparing" ? "Preparando PDF..." : "Descargar PDF"} disabled={pdfFile.status !== "ready"} aria-busy={pdfFile.status === "preparing"} onClick={() => { if (pdfFile.status === "ready") void deliverFile(pdfFile.blob, pdfFileName(result.titulo)); }}><Download aria-hidden="true" /></button>
          </div>
        </header>
        <article aria-label="Reconstrucción" className="kids-article">
          <h1 className="kids-result-title">{result.titulo}</h1>
          {copied && <p role="status" className="kids-result-notice">¡Copiado!</p>}
          {error && <p role="alert" className="kids-result-notice">{error}</p>}
          {pdfFile.status === "failed" && <p role="status" className="kids-result-notice">No se pudo preparar el PDF. Usa Copiar para llevarte el resultado.</p>}
          {outcome.truncated && <p role="status" className="kids-result-notice">El contenido era muy largo: se reconstruyó solo la primera parte.</p>}
          <div className="kids-reading-card">
            {result.bloques.map((bloque, index) => {
              const named = Boolean(bloque.nombre.trim());
              if (named) step += 1;
              const number = step;
              return (
                <section key={`${index}-${bloque.nombre}`} className={`kids-result-block ${!named && index === 0 ? "kids-result-intro" : ""}`}>
                  {named && <h2 className="kids-section-title"><span className="kids-step-bubble" aria-hidden="true">{number}</span>{bloque.nombre}</h2>}
                  {bloque.tipo === "diagrama" ? <pre className="kids-result-diagram" tabIndex={0}>{bloque.contenido}</pre> : (
                    <div className="kids-result-paragraphs">{bloque.contenido.trim().split(/\n\s*\n/).filter(Boolean).map((parrafo, i) => <p key={i}>{renderEmphasis(parrafo, bloque.enfasis)}</p>)}</div>
                  )}
                </section>
              );
            })}
            <div className="kids-next-adventure">
              <img src={explorer.url} alt="Tu compañero explorador" width={1024} height={1536} loading="lazy" />
              <button type="button" onClick={() => explore(nextQuestion)}><span>¿Seguimos explorando? <strong>{nextQuestion}</strong></span><ChevronRight aria-hidden="true" /></button>
            </div>
          </div>
          <section className="kids-related" aria-label="También puedes explorar">
            <h2>También puedes explorar:</h2>
            <div>{topics.map((question, i) => <button type="button" key={question} onClick={() => explore(question)}><span aria-hidden="true">{["☁️", "☀️", "🌱"][i % 3]}</span>{question}</button>)}</div>
          </section>
        </article>
      </div>
    </main>
  );
}
