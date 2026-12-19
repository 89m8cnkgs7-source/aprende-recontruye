import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlignLeft, FileText, Link as LinkIcon, Search, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { useAprendeSession, type Mode } from "@/lib/aprende-session";
import { MAX_PDF_BYTES, extractPdfText } from "@/lib/pdf-text";
import { reconstruct } from "@/lib/reconstruct.functions";
import { cn } from "@/lib/utils";

const TAGLINE = "Comprende cómo funciona realmente cualquier tema.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `APRENDE — ${TAGLINE}` },
      {
        name: "description",
        content:
          "APRENDE reconstruirá una representación más clara para facilitar su comprensión. Pega un texto, un enlace o un PDF.",
      },
      { property: "og:title", content: "APRENDE" },
      { property: "og:description", content: TAGLINE },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const MODES = [
  { id: "buscar", label: "BUSCAR", Icon: Search },
  { id: "enlace", label: "ENLACE", Icon: LinkIcon },
  { id: "texto", label: "TEXTO", Icon: AlignLeft },
  { id: "pdf", label: "PDF", Icon: FileText },
] as const satisfies ReadonlyArray<{ id: Mode; label: string; Icon: typeof FileText }>;

const BOX =
  "w-full rounded-2xl border border-border bg-card text-sm text-foreground transition-colors focus-within:border-ring";
const CHIP =
  "inline-flex h-11 items-center justify-center gap-1 rounded-full border px-2 text-[10px] font-semibold tracking-[0.03em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:gap-2 sm:px-4 sm:text-xs";
const CHIP_IDLE =
  "border-border bg-card text-subtle-foreground hover:border-ring hover:text-foreground";

function Index() {
  const { mode, setMode, query, setQuery, text, setText, url, setUrl, pdf, setPdf, setOutcome } =
    useAprendeSession();
  const [error, setError] = useState<string | null>(null);
  const navigate = Route.useNavigate();

  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const reconstructFn = useServerFn(reconstruct);
  const mutation = useMutation({
    mutationFn: reconstructFn,
    onSuccess: (data) => {
      if (data.ok) {
        setOutcome({ result: data.result, truncated: data.truncated });
        void navigate({ to: "/resultado" });
      } else setError(data.error);
    },
    onError: () => setError("No se pudo reconstruir el contenido. Inténtalo de nuevo."),
  });

  // The text box starts small and grows with what is pasted, up to its max height.
  useEffect(() => {
    const box = textRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight + 2}px`;
  }, [text, mode]);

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

    if (mode === "buscar") {
      if (query.trim() === "") return setError("Escribe primero una pregunta o un tema.");
      setOutcome(null);
      return mutation.mutate({ data: { kind: "search", query: query.trim() } });
    }

    if (mode === "enlace") {
      if (url.trim() === "") return setError("Pega primero un enlace.");
      setOutcome(null);
      return mutation.mutate({ data: { kind: "link", url: url.trim() } });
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

  return (
    <main className="aprende-entry min-h-screen bg-background">
      <div className="mx-auto w-full max-w-[800px] px-5 pb-12 pt-7 sm:px-8 sm:pt-8">
        <p className="text-sm font-bold text-foreground">Buscador APRENDE</p>
        <h1 className="mt-16 text-[30px] font-bold leading-[1.12] tracking-[-0.035em] text-foreground sm:mt-24 sm:text-[38px]">
          {TAGLINE}
        </h1>
        <p className="mt-5 max-w-[680px] text-[15px] font-medium leading-[1.55] text-subtle-foreground sm:text-base">
          Busca un concepto, o pega un enlace, texto o PDF. APRENDE reconstruirá el conocimiento
          para que lo entiendas de verdad.
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-8 sm:mt-10">
          <div
            role="tablist"
            aria-label="Tipo de contenido"
            className="flex flex-wrap gap-1.5 sm:gap-2"
          >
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
                  mode === id
                    ? "border-primary bg-card text-foreground ring-1 ring-primary"
                    : CHIP_IDLE,
                )}
              >
                <Icon className="size-3.5 shrink-0 sm:size-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          <div
            id="panel-contenido"
            role="tabpanel"
            aria-labelledby={`tab-${mode}`}
            className="mt-3"
          >
            {mode === "buscar" && (
              <label
                className={cn(BOX, "flex min-h-[116px] cursor-text items-start gap-3 p-5 sm:p-6")}
              >
                <Search
                  className="mt-1 size-5 shrink-0 text-subtle-foreground"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold">¿Qué quieres comprender?</span>
                  <input
                    aria-label="Pregunta o tema"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    maxLength={500}
                    placeholder="Escribe tu pregunta o tema de interés."
                    className="mt-2 w-full bg-transparent text-sm leading-6 outline-hidden placeholder:text-subtle-foreground"
                  />
                </span>
              </label>
            )}
            {mode === "texto" && (
              <textarea
                ref={textRef}
                rows={2}
                aria-label="Contenido"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Pega aquí tu contenido..."
                className={cn(
                  BOX,
                  "block max-h-80 min-h-[116px] resize-none overflow-y-auto p-5 leading-6 outline-hidden placeholder:text-subtle-foreground focus:border-ring sm:p-6",
                )}
              />
            )}

            {mode === "enlace" && (
              <label
                className={cn(BOX, "flex min-h-[116px] cursor-text items-start gap-3 p-5 sm:p-6")}
              >
                <LinkIcon
                  className="mt-1 size-5 shrink-0 text-subtle-foreground"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold">¿Qué quieres comprender?</span>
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
                    className="mt-2 w-full bg-transparent text-sm leading-6 outline-hidden placeholder:text-subtle-foreground"
                  />
                </span>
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
                      "flex min-h-[116px] items-center justify-start gap-3 p-5 text-subtle-foreground hover:border-ring hover:text-foreground focus-visible:border-ring focus-visible:outline-hidden sm:p-6",
                    )}
                  >
                    <Upload className="size-5" aria-hidden="true" />
                    <span>Toca aquí para elegir un PDF...</span>
                  </button>
                ) : (
                  <div
                    className={cn(
                      BOX,
                      "flex flex-col items-center justify-center gap-4 px-6 py-6 text-center",
                    )}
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
              "min-h-14 w-full rounded-2xl bg-primary px-4 text-xs font-semibold tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60 sm:min-h-16",
              "mt-4",
              mutation.isPending && "animate-pulse",
            )}
          >
            {mutation.isPending ? "COMPRENDIENDO..." : "COMPRENDER TEMA"}
          </button>
          <p className="mt-4 text-center text-xs font-medium leading-5 text-subtle-foreground">
            Reconstruyendo fundamentos, relaciones y mecanismos.
          </p>
          {mutation.isPending && (
            <p className="mt-4 text-center text-xs leading-5 text-muted-foreground">
              Construyendo la representación. Puede tardar alrededor de un minuto.
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
