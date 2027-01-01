import { describe, expect, it } from "vitest";
import { validateKidsCpcGcpi } from "./kids-cpc-gcpi.server";

describe("CPC GCPI quality gate estructural", () => {
  const valid = { titulo: "La lluvia", bloques: [{ nombre: "", tipo: "texto", contenido: "El agua sube como vapor.", pausa: "parrafo", enfasis: [{ texto: "vapor", peso: "semibold" }] }] };
  it("acepta bloques de lectura compatibles", () => expect(validateKidsCpcGcpi(valid).ok).toBe(true));
  it("rechaza énfasis que no existe en el texto", () => expect(validateKidsCpcGcpi({ ...valid, bloques: [{ ...valid.bloques[0], enfasis: [{ texto: "inventado", peso: "bold" }] }] }).ok).toBe(false));
  it("rechaza explicaciones vacías", () => expect(validateKidsCpcGcpi({ titulo: "", bloques: [] }).ok).toBe(false));
});
