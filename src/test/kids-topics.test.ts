import { describe, expect, it } from "vitest";
import { exampleTopics, relatedTopics } from "@/lib/kids-topics";

describe("Infantile exploration", () => {
  it("changes all three examples on the next entry", () => {
    const first = exampleTopics(0).map((t) => t.question);
    const next = exampleTopics(1).map((t) => t.question);
    expect(first).toHaveLength(3);
    expect(next).toHaveLength(3);
    expect(next.every((q) => !first.includes(q))).toBe(true);
  });
  it("keeps three examples after cycling through all groups", () => {
    expect(exampleTopics(4)).toEqual(exampleTopics(0));
  });
  it("uses concepts from the actual explanation for related questions", () => {
    expect(
      relatedTopics({
        titulo: "La lluvia",
        bloques: [
          {
            nombre: "",
            tipo: "texto",
            contenido: "",
            conceptos: ["el vapor de agua", "las nubes", "la temperatura"],
          },
        ],
      }),
    ).toEqual([
      "¿Cómo funciona el vapor de agua?",
      "¿Dónde podemos observar las nubes en la vida cotidiana?",
      "¿Qué pasaría si cambiara la temperatura?",
    ]);
  });
  it("uses the actual title when concept metadata is absent", () => {
    expect(
      relatedTopics({
        titulo: "La gravedad",
        bloques: [{ nombre: "", tipo: "texto", contenido: "" }],
      })[0],
    ).toBe("¿Cómo funciona La gravedad?");
  });
});
