import { z } from "zod";
import { KIDS_CPC_GCPI_PROMPT } from "./kids-cpc-gcpi.prompt";
import { MAX_SOURCE_CHARS, reconstructionSchema, type ReconstructResult } from "./reconstruct.shared";

// Contrato de transporte independiente. El formato de bloques es solo compatibilidad visual.
const responseFormat = { type: "json_schema", json_schema: { name: "kids_cpc_gcpi", strict: true, schema: { type: "object", additionalProperties: false, required: ["titulo", "bloques"], properties: { titulo: { type: "string" }, bloques: { type: "array", items: { type: "object", additionalProperties: false, required: ["nombre", "tipo", "contenido", "pausa", "enfasis"], properties: { nombre: { type: "string" }, tipo: { type: "string", enum: ["texto"] }, contenido: { type: "string" }, pausa: { type: "string", enum: ["ninguna", "parrafo", "unidad", "seccion"] }, enfasis: { type: "array", items: { type: "object", additionalProperties: false, required: ["texto", "peso"], properties: { texto: { type: "string" }, peso: { type: "string", enum: ["medium", "semibold", "bold"] } } } } } } } } } } } as const;
const responseSchema = z.object({ titulo: z.string(), bloques: z.array(z.object({ nombre: z.string(), tipo: z.literal("texto"), contenido: z.string(), pausa: z.enum(["ninguna", "parrafo", "unidad", "seccion"]), enfasis: z.array(z.object({ texto: z.string(), peso: z.enum(["medium", "semibold", "bold"]) })) })) });

export function validateKidsCpcGcpi(value: unknown): { ok: boolean; issues: string[] } {
  const parsed = responseSchema.safeParse(value);
  if (!parsed.success) return { ok: false, issues: ["Estructura inválida"] };
  const { titulo, bloques } = parsed.data;
  const issues: string[] = [];
  if (!titulo.trim() || bloques.length === 0) issues.push("Falta contenido");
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

export async function reconstructKidsSource(source: string): Promise<ReconstructResult> {
  const content = source.trim();
  if (!content) return { ok: false, error: "Escribe una pregunta o un tema." };
  if (content.length > MAX_SOURCE_CHARS) return { ok: false, error: "El texto es demasiado largo. Divídelo en partes." };
  const key = process.env["OPENROUTER_API_KEY"];
  if (!key) return { ok: false, error: "Configura OPENROUTER_API_KEY para generar explicaciones." };
  const models = process.env["OPENROUTER_MODELS"]?.split(",").map(x => x.trim()).filter(Boolean) ?? ["nvidia/nemotron-3.5-super-vl:free"];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  try {
    const response = await fetch("https://<scrubbed-url-domain>/api/v1/chat/completions", {
      method: "POST", signal: controller.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ models, stream: false, max_tokens: 6000, response_format: responseFormat, messages: [
        { role: "system", content: `${KIDS_CPC_GCPI_PROMPT}\n\nEntrega exclusivamente JSON con titulo y bloques. Cada bloque contiene nombre, tipo texto, contenido en texto plano, pausa y enfasis. Usa nombres solo si son necesarios. No añadas otros campos. El esquema es una interfaz de presentación, no un protocolo pedagógico heredado.` },
        { role: "user", content: `Pregunta o contenido del niño:\n${content}` },
      ] })
    });
    if (!response.ok) return { ok: false, error: response.status === 429 ? "Hay demasiadas solicitudes. Inténtalo después." : "No se pudo generar la explicación." };
    const raw: unknown = await response.json();
    const envelope = z.object({ choices: z.array(z.object({ message: z.object({ content: z.string().nullable().optional() }) })).min(1) }).safeParse(raw);
    const text = envelope.success ? envelope.data.choices[0]?.message.content : null;
    if (!text) return { ok: false, error: "La explicación llegó vacía." };
    let json: unknown;
    try { json = JSON.parse(text); } catch { return { ok: false, error: "La explicación llegó en un formato inválido." }; }
    const quality = validateKidsCpcGcpi(json);
    if (!quality.ok) return { ok: false, error: "La explicación no superó el control de estructura y lectura." };
    const compatible = reconstructionSchema.safeParse(json);
    if (!compatible.success) return { ok: false, error: "La explicación no es compatible con la presentación." };
    // La comprobación estructural no certifica precisión científica ni comprensión real.
    return { ok: true, result: compatible.data, truncated: false };
  } catch (error) {
    console.error("KIDS_CPC_GCPI_ERROR", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: "No se pudo completar la explicación. Inténtalo de nuevo." };
  } finally { clearTimeout(timer); }
}
