import { z } from "zod";
import { KIDS_CPC_GCPI_PROMPT } from "./kids-cpc-gcpi.prompt";
import { MAX_SOURCE_CHARS, reconstructionSchema, type ReconstructResult } from "./reconstruct.shared";

const emphasisProperties = {
  texto: { type: "string" },
  peso: { type: "string", enum: ["medium", "semibold", "bold"] },
};
const blockProperties = {
  nombre: { type: "string" },
  tipo: { type: "string", enum: ["texto"] },
  contenido: { type: "string" },
  pausa: { type: "string", enum: ["ninguna", "parrafo", "unidad", "seccion"] },
  enfasis: {
    type: "array",
    items: { type: "object", additionalProperties: false, required: ["texto", "peso"], properties: emphasisProperties },
  },
};
const responseFormat = {
  type: "json_schema",
  json_schema: {
    name: "kids_cpc_gcpi",
    strict: true,
    schema: {
      type: "object", additionalProperties: false, required: ["titulo", "bloques"],
      properties: {
        titulo: { type: "string" },
        bloques: { type: "array", items: { type: "object", additionalProperties: false, required: ["nombre", "tipo", "contenido", "pausa", "enfasis"], properties: blockProperties } },
      },
    },
  },
} as const;

const responseSchema = z.object({
  titulo: z.string(),
  bloques: z.array(z.object({
    nombre: z.string(), tipo: z.literal("texto"), contenido: z.string(),
    pausa: z.enum(["ninguna", "parrafo", "unidad", "seccion"]),
    enfasis: z.array(z.object({ texto: z.string(), peso: z.enum(["medium", "semibold", "bold"]) })),
  })),
});

export function validateKidsCpcGcpi(value: unknown): { ok: boolean; issues: string[] } {
  const parsed = responseSchema.safeParse(value);
  if (!parsed.success) return { ok: false, issues: ["Estructura inválida"] };
  const { titulo, bloques } = parsed.data;
  const issues: string[] = [];
  if (!titulo.trim() || !bloques.length) issues.push("Falta contenido");
  if (bloques.length > 24) issues.push("Demasiados bloques");
  for (const [index, block] of bloques.entries()) {
    if (!block.contenido.trim()) issues.push(`Bloque ${index + 1} vacío`);
    if (block.contenido.length > 8000) issues.push(`Bloque ${index + 1} excesivo`);
    for (const emphasis of block.enfasis) {
      if (!emphasis.texto.trim() || !block.contenido.includes(emphasis.texto)) issues.push(`Énfasis inválido en bloque ${index + 1}`);
    }
  }
  return { ok: issues.length === 0, issues };
}

const completionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable().optional() }) })).min(1),
});

export async function reconstructKidsSource(source: string): Promise<ReconstructResult> {
  const content = source.trim();
  if (!content) return { ok: false, error: "Escribe una pregunta o un tema." };
  if (content.length > MAX_SOURCE_CHARS) return { ok: false, error: "El texto es demasiado largo. Divídelo en partes." };
  const key = process.env["OPENROUTER_API_KEY"];
  if (!key) return { ok: false, error: "Configura OPENROUTER_API_KEY en el servidor." };
  const configured = process.env["OPENROUTER_MODELS"]?.split(",").map((model) => model.trim()).filter(Boolean);
  const models = configured?.length ? configured : ["nvidia/nemotron-3.5-super-vl:free"];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  try {
    const response = await fetch("https://<scrubbed-url-domain>/api/v1/chat/completions", {
      method: "POST", signal: controller.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ models, stream: false, max_tokens: 6000, response_format: responseFormat, messages: [
        { role: "system", content: `${KIDS_CPC_GCPI_PROMPT}\n\nDevuelve exclusivamente JSON: titulo y bloques. Cada bloque incluye nombre, tipo texto, contenido, pausa y enfasis. Enfasis puede ser un arreglo vacío. No añadas campos extra. Esta estructura es solo para la presentación visual.` },
        { role: "user", content: `Pregunta o contenido del niño:\n${content}` },
      ] }),
    });
    if (!response.ok) {
      console.error("KIDS_OPENROUTER_HTTP", { status: response.status });
      if (response.status === 401 || response.status === 403) return { ok: false, error: "Revisa la clave de OpenRouter." };
      if (response.status === 402) return { ok: false, error: "OpenRouter no tiene saldo disponible." };
      if (response.status === 429) return { ok: false, error: "OpenRouter alcanzó el límite de solicitudes." };
      if (response.status === 400 || response.status === 422) return { ok: false, error: "El modelo no aceptó el formato solicitado. Revisa OPENROUTER_MODELS." };
      return { ok: false, error: "OpenRouter no pudo generar la explicación." };
    }
    const raw: unknown = await response.json();
    const envelope = completionSchema.safeParse(raw);
    const text = envelope.success ? envelope.data.choices[0]?.message.content : null;
    if (!text) return { ok: false, error: "OpenRouter devolvió una respuesta vacía." };
    let json: unknown;
    try { json = JSON.parse(text); }
    catch { return { ok: false, error: "El modelo no devolvió JSON válido." }; }
    const quality = validateKidsCpcGcpi(json);
    if (!quality.ok) {
      console.error("KIDS_QUALITY_GATE", { issues: quality.issues });
      return { ok: false, error: "La explicación no superó la validación estructural." };
    }
    const compatible = reconstructionSchema.safeParse(json);
    if (!compatible.success) return { ok: false, error: "El resultado no es compatible con la pantalla." };
    return { ok: true, result: compatible.data, truncated: false };
  } catch (error) {
    console.error("KIDS_CPC_GCPI_ERROR", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: controller.signal.aborted ? "La generación superó los 90 segundos." : "No se pudo completar la explicación." };
  } finally { clearTimeout(timer); }
}
