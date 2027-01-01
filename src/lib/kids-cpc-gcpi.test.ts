import { describe, expect, it } from "vitest";
import {
  diagnoseKidsOutput,
  normalizeKidsOutput,
  parseKidsExplanation,
  parseKidsOpenRouterResponse,
  validateKidsCpcGcpi,
} from "./kids-cpc-gcpi.server";

describe("CPC GCPI quality gate estructural", () => {
  const valid = { titulo: "La lluvia", bloques: [{ nombre: "", tipo: "texto", contenido: "El agua sube como vapor.", pausa: "parrafo", enfasis: [{ texto: "vapor", peso: "semibold" }] }] };
  it("acepta bloques de lectura compatibles", () => expect(validateKidsCpcGcpi(valid).ok).toBe(true));
  it("descarta énfasis inexistente sin borrar el contenido", () => {
    const normalized = normalizeKidsOutput({
      ...valid,
      bloques: [{ ...valid.bloques[0], enfasis: [{ texto: "inventado", peso: "bold" }] }],
    });
    expect(normalized.value).toEqual({
      ...valid,
      bloques: [{ ...valid.bloques[0], enfasis: [] }],
    });
    expect(validateKidsCpcGcpi(normalized.value).ok).toBe(true);
  });
  it("rechaza explicaciones vacías", () => expect(validateKidsCpcGcpi({ titulo: "", bloques: [] }).ok).toBe(false));
  it("rechaza título o contenido solo con espacios", () => {
    expect(validateKidsCpcGcpi({ titulo: "   ", bloques: [{ contenido: "El agua sube." }] }).ok).toBe(false);
    expect(validateKidsCpcGcpi({ titulo: "La lluvia", bloques: [{ contenido: "   " }] }).ok).toBe(false);
  });
  it("descarta peso de énfasis desconocido sin borrar el contenido", () => {
    const normalized = normalizeKidsOutput({
      titulo: "La lluvia",
      bloques: [{ contenido: "El agua sube.", enfasis: [{ texto: "agua", peso: "unknown" }] }],
    });
    expect(normalized.value).toEqual({
      titulo: "La lluvia",
      bloques: [{ contenido: "El agua sube.", enfasis: [] }],
    });
    expect(validateKidsCpcGcpi(normalized.value).ok).toBe(true);
  });
  it("diagnostica ruta y código Zod sin contenido", () => {
    expect(diagnoseKidsOutput({ titulo: "La lluvia", bloques: [{ contenido: 42 }] })).toEqual([
      { code: "invalid_type", path: "bloques.0.contenido", receivedType: "number" },
    ]);
    expect(diagnoseKidsOutput({ titulo: "La lluvia" })).toEqual([
      { code: "invalid_type", path: "bloques", receivedType: "undefined" },
    ]);
  });
  it("normaliza variantes inequívocas de énfasis", () => {
    const normalized = normalizeKidsOutput({
      titulo: "La lluvia",
      bloques: [{
        contenido: "El agua sube como vapor.",
        enfasis: [
          "agua",
          ["vapor", "bold"],
          { text: "sube", weight: "medium" },
          { phrase: "como vapor", weight: "strong" },
        ],
      }],
    });
    expect(normalized.value).toEqual({
      titulo: "La lluvia",
      bloques: [{
        contenido: "El agua sube como vapor.",
        enfasis: [
          { texto: "agua", peso: "semibold" },
          { texto: "vapor", peso: "bold" },
          { texto: "sube", peso: "medium" },
          { texto: "como vapor", peso: "bold" },
        ],
      }],
    });
    expect(normalized.droppedEmphasis).toBe(0);
  });
  it("descarta énfasis irrecoverables sin borrar contenido", () => {
    const normalized = normalizeKidsOutput({
      titulo: "La lluvia",
      bloques: [{
        contenido: "El agua sube.",
        enfasis: [42, { texto: "inventado", peso: "bold" }, { texto: "agua", peso: "unknown" }],
      }],
    });
    expect(normalized.value).toEqual({
      titulo: "La lluvia",
      bloques: [{ contenido: "El agua sube.", enfasis: [] }],
    });
    expect(normalized.droppedEmphasis).toBe(3);
  });
  it("acepta explicación válida aunque el modelo devolvió énfasis string", () => {
    const raw = {
      titulo: "La lluvia",
      bloques: [{ contenido: "El agua sube como vapor.", enfasis: ["agua", "vapor"] }],
    };
    const normalized = normalizeKidsOutput(raw);
    expect(validateKidsCpcGcpi(normalized.value).ok).toBe(true);
  });
});

describe("OpenRouter response adapter", () => {
  const validText = '{"titulo":"La lluvia","bloques":[{"contenido":"El agua sube."}]}';
  it("accepts a normal string response", () => {
    expect(parseKidsOpenRouterResponse({ choices: [{ finish_reason: "stop", message: { content: validText } }] })).toEqual({
      ok: true,
      text: validText,
      finishReason: "stop",
    });
  });
  it("joins text parts returned by a provider", () => {
    const payload = { choices: [{ finish_reason: "stop", message: { content: [
      { type: "text", text: '{"titulo":"La lluvia",' },
      { type: "text", text: '"bloques":[{"contenido":"El agua sube."}]}' },
    ] } }] };
    expect(parseKidsOpenRouterResponse(payload)).toEqual({
      ok: true,
      text: validText,
      finishReason: "stop",
    });
  });
  it("rejects truncated and filtered responses before JSON parsing", () => {
    expect(parseKidsOpenRouterResponse({ choices: [{ finish_reason: "length", message: { content: validText } }] })).toEqual({
      ok: false,
      reason: "truncated",
      finishReason: "length",
    });
    expect(parseKidsOpenRouterResponse({ choices: [{ finish_reason: "content_filter", message: { content: validText } }] })).toEqual({
      ok: false,
      reason: "filtered",
      finishReason: "content_filter",
    });
  });
  it("extracts JSON when introductory prose contains braces", () => {
    const text = 'Nota {informativa}: {"titulo":"La lluvia","bloques":[{"contenido":"El agua sube."}]}';
    expect(parseKidsExplanation(text)).toEqual({
      titulo: "La lluvia",
      bloques: [{ contenido: "El agua sube." }],
    });
  });
  it("returns null for invalid JSON and missing fields remain diagnosable", () => {
    expect(parseKidsExplanation("Texto sin JSON")).toBeNull();
    expect(diagnoseKidsOutput(parseKidsExplanation('{"titulo":"La lluvia"}'))).toEqual([
      { code: "invalid_type", path: "bloques", receivedType: "undefined" },
    ]);
  });
});
