import type { Reconstruction } from "./reconstruct.shared";

export const KIDS_TOPICS = [
  { icon: "🌧️", question: "¿Por qué llueve?" },
  { icon: "🌱", question: "¿Cómo crecen las plantas?" },
  { icon: "🚀", question: "¿Cómo vuelan los cohetes?" },
  { icon: "🌈", question: "¿Cómo se forma el arcoíris?" },
  { icon: "🌙", question: "¿Por qué brilla la Luna?" },
  { icon: "🦋", question: "¿Cómo nacen las mariposas?" },
  { icon: "🐝", question: "¿Cómo hacen miel las abejas?" },
  { icon: "🌊", question: "¿Por qué hay olas en el mar?" },
  { icon: "⭐", question: "¿Por qué brillan las estrellas?" },
  { icon: "🦖", question: "¿Cómo vivían los dinosaurios?" },
  { icon: "🧲", question: "¿Cómo funcionan los imanes?" },
  { icon: "🫧", question: "¿Por qué flotan las burbujas?" },
];

export function exampleTopics(visit: number) {
  const start = (Math.max(0, visit) * 3) % KIDS_TOPICS.length;
  return KIDS_TOPICS.slice(start, start + 3);
}

export function relatedTopics(result: Reconstruction): string[] {
  const concepts = [
    ...new Set(
      result.bloques
        .flatMap((b) => b.conceptos ?? [])
        .map((c) => c.trim())
        .filter(Boolean),
    ),
  ];
  const title = result.titulo.trim();
  // An existing question must not be embedded inside another question.
  // Use other real exploration examples when no concept metadata is available.
  if (!concepts.length && /^[¿?]/.test(title)) {
    return KIDS_TOPICS.map((t) => t.question)
      .filter((q) => q.toLocaleLowerCase("es") !== title.toLocaleLowerCase("es"))
      .slice(0, 3);
  }
  const focus = concepts[0] ?? title;
  return [
    `¿Cómo funciona ${focus}?`,
    `¿Dónde podemos observar ${concepts[1] ?? focus} en la vida cotidiana?`,
    `¿Qué pasaría si cambiara ${concepts[2] ?? focus}?`,
  ];
}
