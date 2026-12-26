import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlignLeft, Search } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAprendeSession, type Mode } from "@/lib/aprende-session";
import { reconstruct } from "@/lib/reconstruct.functions";
import explorer from "@/assets/kids-explorer.asset.json";
import { exampleTopics } from "@/lib/kids-topics";

const TAGLINE = "Explora, pregunta y comprende";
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
    visit,
    setVisit,
    pendingSearch,
    setPendingSearch,
  } = useAprendeSession();
  const [error, setError] = useState<string | null>(null);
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
    return mutation.mutate({ data: { kind: "text", text: text.trim().slice(0, 200_000) } });
  }
  const autoSearch = useRef(false);
  const visitCounted = useRef(false);
  useEffect(() => {
    if (visitCounted.current) return;
    visitCounted.current = true;
    setVisit((v) => v + 1);
  }, [setVisit]);
  useEffect(() => {
    if (!pendingSearch || autoSearch.current) return;
    autoSearch.current = true;
    setPendingSearch(null);
    searchTopic(pendingSearch);
  }, [pendingSearch]);
  function searchTopic(topic: string) {
    if (mutation.isPending) return;
    setMode("buscar");
    setQuery(topic);
    setError(null);
    mutation.mutate({ data: { kind: "search", query: topic } });
  }
  return (
    <main className="kids-home" style={{ backgroundImage: "url(/assets/kids/kids-background.jpg)", backgroundSize: "cover", backgroundPosition: "center" }}>
      <img
        src="/assets/kids/kids-explorer-main.png"
        alt=""
        width={1024}
        height={1536}
        fetchPriority="high"
        className="kids-world"
      />
      <div className="kids-home-content">
        <header className="kids-brand">
          <span aria-hidden="true">📖</span> APRENDE{" "}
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
              Estoy preparando tu explicación. Puede tardar hasta tres minutos.
            </p>
          )}
        </form>
        <p className="kids-explore-label">O elige un ejemplo para explorar:</p>
        <div className="kids-examples" aria-label="Preguntas para explorar">
          {exampleTopics(visit > 0 ? visit - 1 : 0).map((topic) => (
            <button
              type="button"
              disabled={mutation.isPending}
              key={topic.question}
              onClick={() => searchTopic(topic.question)}
            >
              <span aria-hidden="true">{topic.icon}</span>
              {topic.question}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}


