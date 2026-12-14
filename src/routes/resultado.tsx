import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";

import { useAprendeSession } from "@/lib/aprende-session";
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

function Resultado() {
  const { outcome, pdfFile } = useAprendeSession();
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
    <main className="min-h-screen bg-background">
      <div className="mx-auto w-full max-w-xl px-6 pb-20 pt-6">
        <Link
          to="/"
          className="inline-flex min-h-9 items-center gap-2 text-xs tracking-[0.15em] text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          ATRÁS
        </Link>
        <article aria-label="Reconstrucción" className="mt-5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <h1 className="min-w-0 break-words text-[21px] font-medium leading-[26px] text-foreground">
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
          <div className="mt-5 space-y-4">
            {outcome.result.bloques.map((bloque, index) => (
              <div key={`${index}-${bloque.nombre}`}>
                {bloque.nombre.trim() === "" ? (
                  <div className="border-t border-border" />
                ) : (
                  <h2 className="border-t border-border pt-4 text-[11px] font-medium leading-4 tracking-[0.3em] text-muted-foreground">
                    {bloque.nombre.toUpperCase()}
                  </h2>
                )}
                {bloque.tipo === "diagrama" ? (
                  <pre className="mt-2 overflow-x-auto rounded-xl border border-border bg-background p-3 font-mono text-xs leading-[17px] text-subtle-foreground">
                    {bloque.contenido}
                  </pre>
                ) : (
                  <div className="mt-2 space-y-2">
                    {bloque.contenido
                      .trim()
                      .split(/\n\s*\n/)
                      .map((parrafo, i) => (
                        <p
                          key={i}
                          className="whitespace-pre-wrap break-words text-sm leading-5 text-subtle-foreground"
                        >
                          {parrafo}
                        </p>
                      ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </article>
      </div>
    </main>
  );
}
