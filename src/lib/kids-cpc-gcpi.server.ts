import { z } from "zod";
import { KIDS_CPC_GCPI_PROMPT } from "./kids-cpc-gcpi.prompt";
import { MAX_SOURCE_CHARS, reconstructionSchema, type ReconstructResult } from "./reconstruct.shared";

const rawBlock = z.object({
  nombre: z.string().optional(),
  tipo: z.string().optional(),
  contenido: z.string().min(1),
  pausa: z.string().optional(),
  enfasis: z.array(z.object({ texto: z.string(), peso: z.string().optional() })).optional(),
});
const rawResult = z.object({ titulo: z.string().min(1), bloques: z.array(rawBlock).min(1).max(24) });
const envelopeSchema = z.object({ choices: z.array(z.object({ message: z.object({ content: z.string().nullable().optional() }) })).min(1) });

export function validateKidsCpcGcpi(value: unknown): { ok: boolean; issues: string[] } {
  const parsed = rawResult.safeParse(value);
  if (!parsed.success) return { ok: false, issues: ["Formato o contenido incompleto"] };
  const issues: string[] = [];
  for (const [index, block] of parsed.data.bloques.entries()) {
    if (block.contenido.length > 8000) issues.push(`Bloque ${index + 1} demasiado largo`);
  }
  return { ok: issues.length === 0, issues };
}

function parseExplanation(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return JSON.parse(cleaned) as unknown; } catch { /* El modelo puede rodear el JSON de texto. */ }
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(cleaned.slice(start, end + 1)) as unknown; } catch { return null; }
}

function normalizeExplanation(value: unknown) {
  const parsed = rawResult.safeParse(value);
  if (!parsed.success) return null;
  const result = {
    titulo: parsed.data.titulo.trim(),
    bloques: parsed.data.bloques.map((block) => ({
      nombre: block.nombre ?? "",
      tipo: "texto" as const,
      contenido: block.contenido,
      pausa: block.pausa === "parrafo" || block.pausa === "unidad" || block.pausa === "seccion" ? block.pausa : "ninguna" as const,
      enfasis: (block.enfasis ?? []).filter((item) => item.texto.trim() && block.contenido.includes(item.texto)).map((item) => ({
        texto: item.texto,
        peso: item.peso === "bold" || item.peso === "medium" ? item.peso : "semibold" as const,
      })),
    })),
  };
  const compatible = reconstructionSchema.safeParse(result);
  return compatible.success ? compatible.data : null;
}

export async function reconstructKidsSource(source: string): Promise<ReconstructResult> {
  const content = source.trim();
  if (!content) return { ok: false, error: "Escribe una pregunta o un tema." };
  if (content.length > MAX_SOURCE_CHARS) return { ok: false, error: "El texto es demasiado largo. Divídelo en partes." };
  const key = process.env["OPENROUTER_API_KEY"];
  if (!key) return { ok: false, error: "Falta OPENROUTER_API_KEY en el servidor." };
  const configured = process.env["OPENROUTER_MODELS"]?.split(",").map((x) => x.trim()).filter(Boolean);
  const models = configured?.length ? configured : ["nvidia/nemotron-3.5-super-vl:free"];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  try {
    const response = await fetch("https://<scrubbed-url-domain>/api/v1/chat/completions", {
      method: "POST", signal: controller.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ models, stream: false, max_tokens: 4000, messages: [
        { role: "system", content: `${KIDS_CPC_GCPI_PROMPT}\nDevuelve solamente JSON válido con esta estructura: {"titulo":"...","bloques":[{"nombre":"","tipo":"texto","contenido":"...","pausa":"parrafo","enfasis":[]}]}. Cada bloque contiene texto continuo. No uses Markdown ni comentarios fuera del JSON. No inventes hechos.` },
        { role: "user", content: `Pregunta o contenido del niño:\n${content}` },
      ] }),
    });
    if (!response.ok) {
      console.error("KIDS_OPENROUTER_HTTP", response.status);
      if (response.status === 401 || response.status === 403) return { ok: false, error: "La clave de OpenRouter no es válida." };
      if (response.status === 402) return { ok: false, error: "La cuenta de OpenRouter no tiene saldo." };
      if (response.status === 429) return { ok: false, error: "Se alcanzó el límite de OpenRouter." };
      if (response.status === 404) return { ok: false, error: "El modelo de OpenRouter no está disponible. Configura OPENROUTER_MODELS." };
      return { ok: false, error: `OpenRouter devolvió un error HTTP ${response.status}.` };
    }
    const raw: unknown = await response.json();
    const envelope = envelopeSchema.safeParse(raw);
    const text = envelope.success ? envelope.data.choices[0]?.message.content : null;
    if (!text) return { ok: false, error: "OpenRouter devolvió una respuesta vacía." };
    const parsed = parseExplanation(text);
    if (!validateKidsCpcGcpi(parsed).ok) return { ok: false, error: "La respuesta no contiene una explicación completa en JSON." };
    const result = normalizeExplanation(parsed);
    if (!result) return { ok: false, error: "No se pudo presentar la explicación." };
    return { ok: true, result, truncated: false };
  } catch (error) {
    console.error("KIDS_CPC_GCPI_ERROR", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: controller.signal.aborted ? "La generación superó los 90 segundos." : "No se pudo completar la explicación." };
  } finally { clearTimeout(timer); }
}
