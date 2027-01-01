import { describe, expect, it } from "vitest";
import {
  parseKidsExplanation,
  parseKidsOpenRouterResponse,
  validateKidsCpcGcpi,
} from "./kids-cpc-gcpi.server";

describe("CPC GCPI quality gate estructural", () => {
  const valid = { titulo: "La lluvia", bloques: [{ nombre: "", tipo: "texto", contenido: "El agua sube como vapor.", pausa: "parrafo", enfasis: [{ texto: "vapor", peso: "semibold" }] }] };
  it("acepta bloques de lectura compatibles", () => expect(validateKidsCpcGcpi(valid).ok).toBe(true));
  it("rechaza énfasis que no existe en el texto", () => expect(validateKidsCpcGcpi({ ...valid, bloques: [{ ...valid.bloques[0], enfasis: [{ texto: "inventado", peso: "bold" }] }] }).ok).toBe(false));
  it("rechaza explicaciones vacías", () => expect(validateKidsCpcGcpi({ titulo: "", bloques: [] }).ok).toBe(false));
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
});
