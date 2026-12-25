import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { useAprendeSession } from "@/lib/aprende-session";
import explorer from "@/assets/kids-explorer.asset.json";
import { relatedTopics } from "@/lib/kids-topics";
import { deliverFile } from "@/lib/download";
import { pdfFileName } from "@/lib/reconstruction-pdf";

export const Route = createFileRoute("/resultado")({
  head: () => ({
    meta: [
      { title: "Reconstrucción — APRENDE" },
      { name: "description", content: "Lee, copia o descarga tu reconstrucción de APRENDE." },
      { property: "og:title", content: "Reconstrucción — APRENDE" },
      {
        property: "og:description",
        content: "Lee, copia o descarga tu reconstrucción de APRENDE.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Resultado,
});

const ACTION =
  "inline-flex h-9 items-center justify-center rounded-[10px] border border-border px-2.5 text-[10px] font-medium tracking-[0.12em] text-subtle-foreground transition-colors hover:border-ring hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50";

type Emphasis = { texto: string; peso: "medium" | "semibold" | "bold" };

function renderEmphasis(text: string, emphasis: Emphasis[] | undefined) {
  if (!emphasis || emphasis.length === 0) return text;

  const matches = emphasis
    .flatMap((item) => {
      const positions: Array<{ start: number; end: number; item: Emphasis }> = [];
      let start = text.indexOf(item.texto);
      while (start >= 0) {
        positions.push({ start, end: start + item.texto.length, item });
        start = text.indexOf(item.texto, start + item.texto.length);
      }
      return positions;
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);

  if (matches.length === 0) return text;
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const match of matches) {
    if (match.start < cursor) continue;
    if (match.start > cursor) parts.push(text.slice(cursor, match.start));
    const weight =
      match.item.peso === "bold"
        ? "font-bold"
        : match.item.peso === "semibold"
          ? "font-semibold"
          : "font-medium";
    parts.push(
      <strong key={`${match.start}-${match.end}`} className={`kids-highlight ${weight}`}>
        {text.slice(match.start, match.end)}
      </strong>,
    );
    cursor = match.end;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <>{parts}</>;
}

function Resultado() {
  const { outcome, pdfFile, setPendingSearch, setQuery, setMode } = useAprendeSession();
  const navigate = Route.useNavigate();
  function explore(question: string) {
    setMode("buscar");
    setQuery(question);
    setPendingSearch(question);
    void navigate({ to: "/" });
  }
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  if (!outcome) return <Navigate to="/" replace />;

  async function copyResult() {
    if (!outcome) return;
    try {
      await navigator.clipboard.writeText(
        [
          outcome.result.titulo,
          ...outcome.result.bloques.map((b) => `${b.nombre}\n${b.contenido}`.trim()),
        ].join("\n\n"),
      );
      setError(null);
      setCopied(true);
    } catch {
      setError("No se pudo copiar. Selecciona el texto y cópialo a mano.");
    }
  }

  return (
    <main className="kids-reading min-h-screen">
      <div className="mx-auto w-full max-w-[800px] px-4 pb-12 pt-6">
        <header className="kids-reading-header">
          <span className="kids-brand">
            📖 APRENDE{" "}
            <span className="kids-word">
              <i>K</i>
              <i>i</i>
              <i>d</i>
              <i>s</i>
            </span>
          </span>
        </header>
        <Link
          to="/"
          className="inline-flex min-h-9 items-center gap-2 text-xs tracking-[0.15em] text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          ATRÁS
        </Link>
        <article aria-label="Reconstrucción" className="kids-article mt-5">
          <div className="kids-result-heading grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <h1 className="min-w-0 break-words text-[28px] font-semibold leading-[34px] text-foreground sm:text-[32px] sm:leading-[38px]">
              {outcome.result.titulo}
            </h1>
            <div className="flex shrink-0 gap-1.5">
              <button type="button" onClick={copyResult} className={ACTION}>
                {copied ? "COPIADO" : "COPIAR"}
              </button>
              <button
                type="button"
                aria-label="Descargar PDF"
                title={pdfFile.status === "preparing" ? "Preparando PDF..." : "Descargar PDF"}
                disabled={pdfFile.status !== "ready"}
                aria-busy={pdfFile.status === "preparing"}
                className={ACTION}
                onClick={() => {
                  if (pdfFile.status === "ready") {
                    void deliverFile(pdfFile.blob, pdfFileName(outcome.result.titulo));
                  }
                }}
              >
                PDF
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-xs leading-5 text-destructive">
              {error}
            </p>
          )}
          {pdfFile.status === "failed" && (
            <p role="status" className="mt-3 text-xs leading-5 text-muted-foreground">
              No se pudo preparar el PDF. Usa COPIAR para llevarte el resultado.
            </p>
          )}
          {outcome.truncated && (
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              El contenido era muy largo: se reconstruyó solo la primera parte.
            </p>
          )}
          <div className="kids-reading-card mt-5">
            {outcome.result.bloques.map((bloque, index) => (
              <div
                key={`${index}-${bloque.nombre}`}
                className={
                  bloque.pausa === "seccion"
                    ? "mt-8"
                    : bloque.pausa === "unidad"
                      ? "mt-7"
                      : bloque.pausa === "parrafo"
                        ? "mt-4"
                        : index === 0
                          ? ""
                          : "mt-7"
                }
              >
                {bloque.nombre.trim() === "" ? (
                  <div className="border-t border-border" />
                ) : (
                  <h2 className="kids-section-title border-t border-border pt-3 text-[18px] font-semibold leading-[24px] text-foreground sm:text-[21px] sm:leading-[27px]">
                    {bloque.nombre}
                  </h2>
                )}
                {bloque.tipo === "diagrama" ? (
                  <pre className="mt-2 overflow-x-auto rounded-xl border border-border bg-background p-3 font-mono text-xs leading-[17px] text-subtle-foreground">
                    {bloque.contenido}
                  </pre>
                ) : (
                  <div className="mt-3 space-y-[16px]">
                    {bloque.contenido
                      .trim()
                      .split(/\n\s*\n/)
                      .map((parrafo, i) => (
                        <p
                          key={i}
                          className="whitespace-pre-wrap break-words text-[16px] leading-[1.65] text-subtle-foreground sm:text-[18px]"
                        >
                          {renderEmphasis(parrafo, bloque.enfasis)}
                        </p>
                      ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="kids-next-adventure">
            <img
              src={explorer.url}
              alt="Tu compañero explorador"
              width={1024}
              height={1536}
              loading="lazy"
            />
            <button
              type="button"
              onClick={() => explore(relatedTopics(outcome.result)[0] ?? outcome.result.titulo)}
            >
              <span>
                ¿Seguimos explorando?<strong>{relatedTopics(outcome.result)[0]}</strong>
              </span>
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
          <section className="kids-related" aria-label="También puedes explorar">
            <h2>También puedes explorar:</h2>
            <div>
              {relatedTopics(outcome.result).map((question, i) => (
                <button type="button" key={question} onClick={() => explore(question)}>
                  <span aria-hidden="true">{["☁️", "☀️", "🌱"][i]}</span>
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
