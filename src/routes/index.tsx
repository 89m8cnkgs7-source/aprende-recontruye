import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download, FileText, Link as LinkIcon, Search, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { deliverFile } from "@/lib/download";
import { MAX_PDF_BYTES, extractPdfText } from "@/lib/pdf-text";
import { reconstruct } from "@/lib/reconstruct.functions";
import type { Reconstruction } from "@/lib/reconstruct.shared";
import { buildReconstructionPdf, pdfFileName } from "@/lib/reconstruction-pdf";
import { cn } from "@/lib/utils";

const TAGLINE = "Comprende cómo funciona realmente cualquier tema.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `APRENDE — ${TAGLINE}` },
      {
        name: "description",
        content:
          "Pega un texto, un enlace o un PDF. APRENDE reconstruirá una representación más clara para facilitar su comprensión.",
      },
      { property: "og:title", content: "APRENDE" },
      { property: "og:description", content: TAGLINE },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

type Mode = "texto" | "enlace" | "pdf" | "buscar";

const MODES = [
  { id: "buscar", label: "BUSCAR", Icon: Search },
  { id: "enlace", label: "ENLACE", Icon: LinkIcon },
  { id: "texto", label: "TEXTO", Icon: FileText },
  { id: "pdf", label: "PDF", Icon: FileText },
] as const satisfies ReadonlyArray<{ id: Mode; label: string; Icon: typeof FileText }>;

type PdfState =
  | { status: "empty" }
  | { status: "reading"; name: string }
  | { status: "ready"; name: string; pages: number; text: string };

type Outcome = { result: Reconstruction; truncated: boolean };

// The result's PDF is built as soon as the result arrives, so the button only hands it over.
type PdfFile = { status: "preparing" } | { status: "ready"; blob: Blob } | { status: "failed" };

const BOX =
  "w-full rounded-2xl border border-border bg-background text-sm text-foreground transition-colors focus-within:border-ring";
const CHIP =
  "inline-flex h-9 items-center gap-2.5 rounded-[10px] border px-[17px] text-xs font-medium tracking-[0.2em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const CHIP_IDLE =
  "border-border text-subtle-foreground/75 hover:border-ring hover:text-foreground";

function toPlainText({ result }: Outcome): string {
  return [result.titulo, ...result.bloques.map((b) => `${b.nombre}\n${b.contenido}`.trim())].join("\n\n");
}

function Index() {
  const [mode, setMode] = useState<Mode>("buscar");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [query, setQuery] = useState("");
  const [pdf, setPdf] = useState<PdfState>({ status: "empty" });
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [copied, setCopied] = useState(false);
  const [pdfFile, setPdfFile] = useState<PdfFile>({ status: "preparing" });

  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLElement>(null);

  const reconstructFn = useServerFn(reconstruct);
  const mutation = useMutation({
    mutationFn: reconstructFn,
    onSuccess: (data) => {
      if (data.ok) setOutcome({ result: data.result, truncated: data.truncated });
      else setError(data.error);
    },
    onError: () => setError("No se pudo reconstruir el contenido. Inténtalo de nuevo."),
  });

  useEffect(() => {
    if (outcome) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [outcome]);

  // The text box starts small and grows with what is pasted, up to its max height.
  useEffect(() => {
    const box = textRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight + 2}px`;
  }, [text, mode]);

  useEffect(() => {
    if (!outcome) return;
    let current = true;
    setPdfFile({ status: "preparing" });
    buildReconstructionPdf(outcome.result)
      .then((blob) => current && setPdfFile({ status: "ready", blob }))
      .catch((cause: unknown) => {
        console.error(cause);
        if (current) setPdfFile({ status: "failed" });
      });
    return () => {
      current = false;
    };
  }, [outcome]);

  function selectMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  async function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // lets the same file be picked again
    if (!file) return;
    setError(null);
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Ese archivo no es un PDF.");
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setError("Ese PDF pesa demasiado. El máximo es 20 MB.");
      return;
    }
    setPdf({ status: "reading", name: file.name });
    try {
      const { text: pdfText, pages } = await extractPdfText(file);
      if (pdfText.length < 40) {
        setPdf({ status: "empty" });
        setError("Ese PDF no tiene texto que se pueda leer; parece una imagen escaneada.");
        return;
      }
      setPdf({ status: "ready", name: file.name, pages, text: pdfText });
    } catch (cause) {
      console.error(cause);
      setPdf({ status: "empty" });
      setError("No se pudo leer ese PDF. Prueba con otro archivo.");
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.isPending) return;
    setError(null);

    if (mode === "enlace") {
      if (url.trim() === "") return setError("Pega primero un enlace.");
      setOutcome(null);
      return mutation.mutate({ data: { kind: "link", url: url.trim() } });
    }

    if (mode === "buscar") {
      if (query.trim() === "") return setError("Escribe primero qué quieres buscar.");
      setOutcome(null);
      return mutation.mutate({ data: { kind: "search", query: query.trim() } });
    }

    if (mode === "pdf" && pdf.status === "reading") {
      return setError("Espera a que termine de leerse el PDF.");
    }
    const source = mode === "texto" ? text.trim() : pdf.status === "ready" ? pdf.text : "";
    if (source === "") {
      return setError(mode === "texto" ? "Pega primero un texto." : "Elige primero un PDF.");
    }
    setOutcome(null);
    return mutation.mutate({ data: { kind: "text", text: source.slice(0, 200_000) } });
  }

  async function copyResult() {
    if (!outcome) return;
    try {
      await navigator.clipboard.writeText(toPlainText(outcome));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("No se pudo copiar. Selecciona el texto y cópialo a mano.");
    }
  }

  function startOver() {
    setText("");
    setUrl("");
    setQuery("");
    setPdf({ status: "empty" });
    setError(null);
    setOutcome(null);
    setCopied(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto w-full max-w-xl px-6 pb-20 pt-9">
        <h1 className="text-center text-[40px] font-medium leading-none tracking-[0.3em] text-foreground">
          APRENDE
        </h1>
        <p className="mt-7 text-center text-[17px] font-light leading-[23px] text-subtle-foreground">
          {TAGLINE}
        </p>
        <p className="mt-4 px-3 text-center text-sm leading-5 text-muted-foreground">
          Pega un texto, un enlace o un PDF. APRENDE reconstruirá una representación más clara
          para facilitar su comprensión.
        </p>

        <form
          onSubmit={onSubmit}
          noValidate
          className="mt-9 rounded-3xl border border-border bg-card p-[21px]"
        >
          <div role="tablist" aria-label="Tipo de contenido" className="flex flex-wrap gap-2">
            {MODES.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-selected={mode === id}
                aria-controls="panel-contenido"
                onClick={() => selectMode(id)}
                className={cn(
                  CHIP,
                  mode === id ? "border-primary bg-primary text-primary-foreground" : CHIP_IDLE,
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          <div id="panel-contenido" role="tabpanel" aria-labelledby={`tab-${mode}`} className="mt-5">
            {mode === "texto" && (
              <textarea
                ref={textRef}
                rows={3}
                aria-label="Contenido"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Pega aquí tu contenido..."
                className={cn(
                  BOX,
                  "block max-h-80 min-h-[106px] resize-none overflow-y-auto p-[17px] leading-6 outline-hidden placeholder:text-faint-foreground focus:border-ring",
                )}
              />
            )}

            {mode === "enlace" && (
              <label className={cn(BOX, "block cursor-text p-[17px]")}>
                <input
                  aria-label="Enlace"
                  type="text"
                  inputMode="url"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="Pega aquí el enlace..."
                  className="w-full bg-transparent leading-6 outline-hidden placeholder:text-faint-foreground"
                />
              </label>
            )}

            {mode === "buscar" && (
              <label className={cn(BOX, "block cursor-text p-[17px]")}>
                <input
                  aria-label="Búsqueda"
                  type="search"
                  enterKeyHint="search"
                  maxLength={500}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Escribe qué quieres comprender..."
                  className="w-full bg-transparent leading-6 outline-hidden placeholder:text-faint-foreground"
                />
              </label>
            )}

            {mode === "pdf" && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  aria-label="Archivo PDF"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={onFileChange}
                />
                {pdf.status === "empty" ? (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className={cn(
                      BOX,
                      "flex h-[106px] flex-col items-center justify-center gap-3 px-6 text-faint-foreground hover:border-ring hover:text-subtle-foreground focus-visible:border-ring focus-visible:outline-hidden",
                    )}
                  >
                    <Upload className="size-5" aria-hidden="true" />
                    <span>Toca aquí para elegir un PDF...</span>
                  </button>
                ) : (
                  <div
                    className={cn(BOX, "flex flex-col items-center justify-center gap-4 px-6 py-6 text-center")}
                  >
                    <FileText className="size-5 text-subtle-foreground" aria-hidden="true" />
                    <div className="min-w-0 max-w-full">
                      <p className="truncate text-foreground">{pdf.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">
                        {pdf.status === "reading"
                          ? "Leyendo el PDF..."
                          : `${pdf.pages} ${pdf.pages === 1 ? "página" : "páginas"} · listo`}
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className={cn(CHIP, CHIP_IDLE)}
                      >
                        CAMBIAR
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPdf({ status: "empty" });
                          setError(null);
                        }}
                        className={cn(CHIP, CHIP_IDLE)}
                      >
                        QUITAR
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {error && (
            <p role="alert" className="mt-4 text-sm leading-6 text-destructive">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            aria-busy={mutation.isPending}
            className={cn(
              "h-12 w-full rounded-2xl bg-primary text-[13px] font-semibold tracking-[0.3em] text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60",
              error ? "mt-4" : "mt-[26px]",
              mutation.isPending && "animate-pulse",
            )}
          >
            {mutation.isPending ? "RECONSTRUYENDO..." : "RECONSTRUIR"}
          </button>
          {mutation.isPending && (
            <p className="mt-4 text-center text-xs leading-5 text-muted-foreground">
              Construyendo la representación. Puede tardar alrededor de un minuto.
            </p>
          )}
        </form>

        {outcome && (
          <section
            ref={resultRef}
            aria-label="Reconstrucción"
            className="mt-8 scroll-mt-6 rounded-3xl border border-border bg-card p-[21px]"
          >
            <p className="text-[11px] font-medium tracking-[0.3em] text-muted-foreground">
              RECONSTRUCCIÓN
            </p>
            <h2 className="mt-2 text-[21px] font-medium leading-[26px] text-foreground">
              {outcome.result.titulo}
            </h2>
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
                    <h3 className="border-t border-border pt-4 text-[11px] font-medium leading-4 tracking-[0.3em] text-muted-foreground">
                      {bloque.nombre.toUpperCase()}
                    </h3>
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

            <div className="mt-6 flex flex-wrap gap-2">
              <button type="button" onClick={copyResult} className={cn(CHIP, CHIP_IDLE)}>
                {copied ? "COPIADO" : "COPIAR"}
              </button>
              {pdfFile.status !== "failed" && (
                <button
                  type="button"
                  disabled={pdfFile.status !== "ready"}
                  onClick={() => {
                    if (pdfFile.status === "ready") {
                      void deliverFile(pdfFile.blob, pdfFileName(outcome.result.titulo));
                    }
                  }}
                  className={cn(CHIP, CHIP_IDLE, "disabled:opacity-50")}
                >
                  <Download className="size-3.5 shrink-0" aria-hidden="true" />
                  {pdfFile.status === "ready" ? "DESCARGAR PDF" : "PREPARANDO PDF..."}
                </button>
              )}
              <button type="button" onClick={startOver} className={cn(CHIP, CHIP_IDLE)}>
                NUEVO
              </button>
            </div>
            {pdfFile.status === "failed" && (
              <p role="status" className="mt-4 text-xs leading-5 text-muted-foreground">
                No se pudo preparar el PDF. Usa COPIAR para llevarte el resultado.
              </p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
