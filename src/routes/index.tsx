import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlignLeft, Search } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAprendeSession, type Mode } from "@/lib/aprende-session";
import { reconstruct } from "@/lib/reconstruct.functions";
import { MAX_INPUT_CHARS } from "@/lib/reconstruct.shared";
import { KIDS_TOPICS } from "@/lib/kids-topics";
import { KidsBookIcon } from "@/components/kids-book-icon";

const TAGLINE = "Explora, pregunta y comprende";
const EXAMPLES_KEY = "aprende-kids-home-examples-v1";
const INITIAL_EXAMPLES = [0, 1, 2];
function nextExamples(current: number[], clicked: number) {
  const used = new Set(current);
  const replacement = KIDS_TOPICS.findIndex((_, index) => !used.has(index));
  if (replacement < 0) return current;
  return current.map((index) => (index === clicked ? replacement : index));
}
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `APRENDE Kids — ${TAGLINE}` },
      {
        name: "description",
        content:
          "APRENDE reconstruye explicaciones para facilitar su comprensión. Escribe un tema o pega un texto.",
      },
      { property: "og:title", content: "APRENDE Kids" },
      { property: "og:description", content: TAGLINE },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});
const MODES = [
  { id: "buscar", label: "BUSCAR", Icon: Search },
  { id: "texto", label: "TEXTO", Icon: AlignLeft },
] as const;
function Index() {
  const {
    mode,
    setMode,
    query,
    setQuery,
    text,
    setText,
    setOutcome,
    pendingSearch,
    setPendingSearch,
  } = useAprendeSession();
  const [error, setError] = useState<string | null>(null);
  const [homeExamples, setHomeExamples] = useState<number[]>(INITIAL_EXAMPLES);
  const [loadingStage, setLoadingStage] = useState(0);
  const navigate = Route.useNavigate();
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
  const mutate = mutation.mutate;
  useEffect(() => {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(EXAMPLES_KEY) ?? "null");
      if (
        Array.isArray(saved) &&
        saved.length === 3 &&
        saved.every((v) => Number.isInteger(v) && v >= 0 && v < KIDS_TOPICS.length) &&
        new Set(saved).size === 3
      )
        setHomeExamples(saved);
    } catch {
      /* Keep the initial examples when storage is unavailable. */
    }
  }, []);
  useEffect(() => {
    if (!mutation.isPending) {
      setLoadingStage(0);
      return;
    }
    setLoadingStage(0);
    const timer = window.setInterval(
      () => setLoadingStage((stage) => Math.min(2, stage + 1)),
      7000,
    );
    return () => window.clearInterval(timer);
  }, [mutation.isPending]);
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
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.isPending) return;
    setError(null);
    setOutcome(null);
    if (mode === "buscar") {
      if (!query.trim()) return setError("Escribe primero una pregunta o un tema.");
      return mutation.mutate({ data: { kind: "search", query: query.trim() } });
    }
    if (!text.trim()) return setError("Pega primero un texto.");
    return mutation.mutate({ data: { kind: "text", text: text.trim().slice(0, MAX_INPUT_CHARS) } });
  }
  const autoSearch = useRef(false);
  useEffect(() => {
    if (!pendingSearch || autoSearch.current) return;
    autoSearch.current = true;
    setPendingSearch(null);
    setMode("buscar");
    setQuery(pendingSearch);
    setError(null);
    mutate({ data: { kind: "search", query: pendingSearch } });
  }, [pendingSearch, mutate, setMode, setPendingSearch, setQuery]);
  function searchTopic(topic: string) {
    if (mutation.isPending) return;
    setMode("buscar");
    setQuery(topic);
    setError(null);
    mutation.mutate({ data: { kind: "search", query: topic } });
  }
  function selectExample(index: number) {
    if (mutation.isPending) return;
    const topic = KIDS_TOPICS[index];
    if (!topic) return;
    const next = nextExamples(homeExamples, index);
    setHomeExamples(next);
    try {
      window.sessionStorage.setItem(EXAMPLES_KEY, JSON.stringify(next));
    } catch {
      /* Storage is optional. */
    }
    searchTopic(topic.question);
  }
  return (
    <main
      className="kids-home"
      style={{
        backgroundImage: "url(/assets/kids/kids-background.jpg)",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <img
        src="/assets/kids/kids-explorer-main.webp"
        alt=""
        width={1024}
        height={1536}
        fetchPriority="high"
        className="kids-world"
      />
      <div className="kids-home-content">
        <header className="kids-brand">
          <KidsBookIcon /> APRENDE{" "}
          <span className="kids-word">
            <i>K</i>
            <i>i</i>
            <i>d</i>
            <i>s</i>
          </span>
        </header>
        <div className="kids-welcome">
          <p>
            ¡Hola!
            <br />
            ¿Qué quieres
            <br />
            comprender
            <br />
            hoy?
          </p>
        </div>
        <h1 className="kids-headline">
          Explora, pregunta
          <br />y <em>comprende</em>
          <span aria-hidden="true"> ✨</span>
        </h1>
        <p className="kids-description">
          Descubre cómo funcionan las cosas,
          <br />
          por qué suceden y cómo se relacionan.
        </p>
        <form onSubmit={onSubmit} noValidate className="kids-form">
          <div role="tablist" aria-label="Tipo de contenido" className="kids-tabs">
            {MODES.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mode === id}
                onClick={() => selectMode(id)}
                disabled={mutation.isPending}
              >
                <Icon size={14} aria-hidden="true" />
                {label === "BUSCAR" ? "Pregunta" : "Pegar texto"}
              </button>
            ))}
          </div>
          {mode === "buscar" ? (
            <label className="kids-input">
              <Search size={23} aria-hidden="true" />
              <input
                aria-label="Pregunta o tema"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                maxLength={500}
                placeholder="Escribe tu pregunta o tema..."
              />
            </label>
          ) : (
            <textarea
              ref={textRef}
              rows={2}
              aria-label="Contenido"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Pega aquí el texto que quieres comprender..."
              className="kids-textarea"
            />
          )}
          {error && (
            <p role="alert" className="kids-error">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="kids-understand"
            disabled={mutation.isPending}
            aria-busy={mutation.isPending}
          >
            <Search size={23} aria-hidden="true" />
            {mutation.isPending ? "Comprendiendo..." : "Comprender"}
          </button>
          {mutation.isPending && (
            <p role="status" className="kids-loading">
              {
                [
                  mode === "buscar" ? "Analizando tu pregunta..." : "Analizando tu texto...",
                  "Organizando las ideas...",
                  "Preparando tu explicación...",
                ][loadingStage]
              }{" "}
              Esto puede tardar unos momentos.
            </p>
          )}
        </form>
        <p className="kids-explore-label">O elige un ejemplo para explorar:</p>
        <div className="kids-examples" aria-label="Preguntas para explorar">
          {homeExamples.map((index) => {
            const topic = KIDS_TOPICS[index];
            return topic ? (
              <button
                type="button"
                disabled={mutation.isPending}
                key={index}
                onClick={() => selectExample(index)}
              >
                <span aria-hidden="true">{topic.icon}</span>
                {topic.question}
              </button>
            ) : null;
          })}
        </div>
      </div>
    </main>
  );
}
