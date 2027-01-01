import { describe, expect, it } from "vitest";
import { buildResultSummary, buildResultText } from "@/lib/result-text";

const result = {
  titulo: "La lluvia",
  bloques: [
    {
      nombre: "Cómo empieza",
      tipo: "texto" as const,
      contenido: "El Sol calienta el agua. Después se evapora.",
      enfasis: [
        { texto: "El Sol", peso: "bold" as const },
        { texto: "se evapora", peso: "semibold" as const },
      ],
    },
    {
      nombre: "Alcance e incertidumbres",
      tipo: "texto" as const,
      contenido: "Este cierre meta no debe aparecer en el resumen.",
    },
    {
      nombre: "La caída",
      tipo: "texto" as const,
      contenido: "El vapor se enfría y cae como lluvia.",
      enfasis: [{ texto: "lluvia", peso: "bold" as const }],
    },
  ],
};

describe("result summary and copied text", () => {
  it("includes meta closing and removes the opening phrase duplicated in step one", () => {
    const summary = buildResultSummary(result, "El Sol calienta el agua.");
    expect(summary.flatMap((step) => step.paragraphs).join(" ")).not.toContain("Este cierre meta");
    expect(summary[0]?.paragraphs[0]).not.toContain("El Sol calienta el agua.");
    expect(summary[0]?.paragraphs[0]).toContain("Después se evapora.");
  });

  it("uses the visible question and the same summary/full order for copy", () => {
    const text = buildResultText({
      displayQuestion: "¿Por qué llueve?",
      result,
      opening: "El Sol calienta el agua.",
    });
    expect(text.indexOf("¿Por qué llueve?")).toBeLessThan(text.indexOf("Paso 1"));
    expect(text.indexOf("Paso 1")).toBeLessThan(text.indexOf("Explicación completa"));
    expect(text).toContain("Explicación completa");
    expect(text).toContain("Este cierre meta no debe aparecer en el resumen.");
  });

  it("keeps emphasis aligned with summary paragraphs after opening removal", () => {
    const summary = buildResultSummary(result, "El Sol calienta el agua.");
    expect(summary[0]?.paragraphs[0]).toBe("Después se evapora.");
    expect(summary[0]?.paragraphEmphasis?.[0]).toEqual([{ texto: "se evapora", peso: "semibold" }]);
    expect(summary.flatMap((step) => step.paragraphEmphasis ?? []).flat()).not.toContain(
      expect.objectContaining({ texto: "El Sol" }),
    );
    expect(summary.flatMap((step) => step.paragraphs).join(" ")).not.toContain("Este cierre meta");
  });
});
