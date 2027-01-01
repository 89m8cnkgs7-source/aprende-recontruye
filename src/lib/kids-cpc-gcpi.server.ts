import { z } from "zod";
import { KIDS_CPC_GCPI_PROMPT } from "./kids-cpc-gcpi.prompt";
import { MAX_SOURCE_CHARS, reconstructionSchema, type ReconstructResult } from "./reconstruct.shared";

const emphasisSchema = z.object({
  texto: z.string().trim().min(1),
  peso: z.enum(["medium", "semibold", "bold"]).optional(),
});
const emphasisWeightSchema = z.enum(["medium", "semibold", "bold"]);
const blockSchema = z.object({
  contenido: z.string().trim().min(1),
  nombre: z.string().optional(),
  pausa: z.string().optional(),
  enfasis: z.array(emphasisSchema).optional(),
});
const outputSchema = z.object({
  titulo: z.string().trim().min(1),
  bloques: z.array(blockSchema).min(1).max(24),
});
const textPartSchema = z.object({ type: z.string().optional(), text: z.string().optional() });
const apiSchema = z.object({
  choices: z.array(z.object({
    finish_reason: z.string().nullable().optional(),
    message: z.object({
      content: z.union([z.string(), z.array(textPartSchema), z.null()]).optional(),
    }),
  })).min(1),
});

export type KidsOpenRouterResponse =
  | { ok: true; text: string; finishReason: string | null }
  | { ok: false; reason: "unexpected" | "empty" | "truncated" | "filtered" | "tool-call" | "error"; finishReason: string | null };

export function parseKidsOpenRouterResponse(payload: unknown): KidsOpenRouterResponse {
  const envelope = apiSchema.safeParse(payload);
  if (!envelope.success) return { ok: false, reason: "unexpected", finishReason: null };
  const choice = envelope.data.choices[0];
  const finishReason = choice?.finish_reason ?? null;
  const content = choice?.message.content;
  const text = typeof content === "string"
    ? content
    : Array.isArray(content)
      ? content.map((part) => part.text ?? "").join("")
      : "";
  if (!text.trim()) return { ok: false, reason: "empty", finishReason };
  if (finishReason === "length") return { ok: false, reason: "truncated", finishReason };
  if (finishReason === "content_filter") return { ok: false, reason: "filtered", finishReason };
  if (finishReason === "tool_calls") return { ok: false, reason: "tool-call", finishReason };
  if (finishReason === "error") return { ok: false, reason: "error", finishReason };
  if (finishReason && finishReason !== "stop") return { ok: false, reason: "error", finishReason };
  return { ok: true, text, finishReason };
}

export type KidsOutputDiagnostic = { code: string; path: string; receivedType?: string };

export function diagnoseKidsOutput(value: unknown): KidsOutputDiagnostic[] {
  const parsed = outputSchema.safeParse(value);
  if (parsed.success) return [];
  return parsed.error.issues.map((issue) => {
    const path = issue.path.length ? issue.path.join(".") : "root";
    let receivedType: string | undefined;
    if (issue.code === "invalid_type") {
      let current: unknown = value;
      for (const segment of issue.path) {
        if (typeof current !== "object" || current === null) {
          current = undefined;
          break;
        }
        current = (current as Record<PropertyKey, unknown>)[segment as PropertyKey];
      }
      receivedType = Array.isArray(current)
        ? "array"
        : current === null
          ? "null"
          : typeof current;
    }
    return { code: issue.code, path, ...(receivedType ? { receivedType } : {}) };
  });
}

type NormalizedKidsOutput = {
  value: unknown;
  droppedEmphasis: number;
  receivedTypes: string[];
};

function receivedType(value: unknown): string {
  return Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
}

function normalizeWeight(value: unknown): "medium" | "semibold" | "bold" | null {
  if (value === undefined || value === null) return "semibold";
  if (value === "strong") return "bold";
  const parsed = emphasisWeightSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function normalizeEmphasis(value: unknown): { texto: string; peso: "medium" | "semibold" | "bold" } | null {
  if (typeof value === "string") {
    const texto = value.trim();
    return texto ? { texto, peso: "semibold" } : null;
  }
  if (Array.isArray(value)) {
    const texto = typeof value[0] === "string" ? value[0].trim() : "";
    const peso = normalizeWeight(value[1]);
    return texto && peso ? { texto, peso } : null;
  }
  if (typeof value !== "object" || value === null) return null;
  const item = value as Record<string, unknown>;
  const rawText = item["texto"] ?? item["text"] ?? item["phrase"];
  if (typeof rawText !== "string") return null;
  const texto = rawText.trim();
  const peso = normalizeWeight(item["peso"] ?? item["weight"]);
  return texto && peso ? { texto, peso } : null;
}

export function normalizeKidsOutput(value: unknown): NormalizedKidsOutput {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { value, droppedEmphasis: 0, receivedTypes: [] };
  }
  const root = value as Record<string, unknown>;
  if (!Array.isArray(root["bloques"])) {
    return { value, droppedEmphasis: 0, receivedTypes: [] };
  }
  let droppedEmphasis = 0;
  const receivedTypes: string[] = [];
  const bloques = root["bloques"].map((rawBlock) => {
    if (typeof rawBlock !== "object" || rawBlock === null || Array.isArray(rawBlock)) return rawBlock;
    const block = rawBlock as Record<string, unknown>;
    if (!Array.isArray(block["enfasis"])) return block;
    const enfasis = block["enfasis"].flatMap((rawEmphasis) => {
      receivedTypes.push(receivedType(rawEmphasis));
      const normalized = normalizeEmphasis(rawEmphasis);
      if (!normalized) {
        droppedEmphasis += 1;
        return [];
      }
      const content = typeof block["contenido"] === "string" ? block["contenido"] : "";
      if (!content.includes(normalized.texto)) {
        droppedEmphasis += 1;
        return [];
      }
      return [normalized];
    });
    return { ...block, enfasis };
  });
  return {
    value: { ...root, bloques },
    droppedEmphasis,
    receivedTypes,
  };
}

export function validateKidsCpcGcpi(value: unknown): { ok: boolean; issues: string[]; diagnostics: KidsOutputDiagnostic[] } {
  const normalized = normalizeKidsOutput(value);
  const parsed = outputSchema.safeParse(normalized.value);
  if (!parsed.success) {
    return {
      ok: false,
      issues: ["Formato o contenido incompleto"],
      diagnostics: diagnoseKidsOutput(value),
    };
  }
  const issues: string[] = [];
  for (const block of parsed.data.bloques) {
    if (block.contenido.length > 8000) {
      issues.push("Bloque demasiado largo");
    }
    for (const emphasis of block.enfasis ?? []) {
      if (!emphasis.texto.trim() || !block.contenido.includes(emphasis.texto)) {
        issues.push("Énfasis inexistente en el contenido");
      }
    }
  }
  return { ok: !issues.length, issues, diagnostics: [] };
}

export function parseKidsExplanation(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return JSON.parse(cleaned) as unknown; } catch { /* tolerate code fences */ }
  for (let start = cleaned.indexOf("{"); start >= 0; start = cleaned.indexOf("{", start + 1)) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let index = start; index < cleaned.length; index += 1) {
      const character = cleaned[index];
      if (inString) {
        if (escaped) escaped = false;
        else if (character === "\\") escaped = true;
        else if (character === '"') inString = false;
        continue;
      }
      if (character === '"') inString = true;
      else if (character === "{") depth += 1;
      else if (character === "}" && --depth === 0) {
        try { return JSON.parse(cleaned.slice(start, index + 1)) as unknown; } catch { break; }
      }
    }
  }
  return null;
}

function normalizeExplanation(value: unknown) {
  const normalized = normalizeKidsOutput(value);
  const parsed = outputSchema.safeParse(normalized.value);
  if (!parsed.success) return null;
  const compatible = reconstructionSchema.safeParse({
    titulo: parsed.data.titulo,
    bloques: parsed.data.bloques.map((block) => ({
      nombre: block.nombre ?? "", tipo: "texto", contenido: block.contenido,
      pausa: block.pausa === "parrafo" || block.pausa === "unidad" || block.pausa === "seccion" ? block.pausa : "ninguna",
      enfasis: (block.enfasis ?? []).filter((e) => block.contenido.includes(e.texto)).map((e) => ({ texto: e.texto, peso: e.peso ?? "semibold" })),
    })),
  });
  return compatible.success ? compatible.data : null;
}

// Log only bounded error classifications, never request headers, API keys, prompts or response bodies.
function safeFailure(error: unknown): { name: string; message: string; causeName: string; causeMessage: string } {
  const item = error instanceof Error ? error : null;
  const cause = item?.cause instanceof Error ? item.cause : null;
  const classify = (message: string): string => {
    const value = message.toLowerCase();
    if (value.includes("fetch failed")) return "fetch failed";
    if (value.includes("network")) return "network failure";
    if (value.includes("timeout") || value.includes("timed out")) return "timeout";
    if (value.includes("certificate") || value.includes("tls") || value.includes("ssl")) return "TLS/certificate failure";
    if (value.includes("dns") || value.includes("enotfound")) return "DNS resolution failure";
    if (value.includes("abort")) return "aborted";
    return "other (details withheld)";
  };
  return { name: item?.name ?? typeof error, message: classify(item?.message ?? ""), causeName: cause?.name ?? "none", causeMessage: classify(cause?.message ?? "") };
}

export async function reconstructKidsSource(source: string): Promise<ReconstructResult> {
  const content = source.trim();
  if (!content) return { ok: false, error: "Escribe una pregunta o un tema." };
  if (content.length > MAX_SOURCE_CHARS) return { ok: false, error: "El texto es demasiado largo. Divídelo en partes." };
  const key = process.env["OPENROUTER_API_KEY"];
  if (!key) return { ok: false, error: "Falta OPENROUTER_API_KEY en el servidor." };
  const configured = process.env["OPENROUTER_MODELS"]?.split(",").map((model) => model.trim()).filter(Boolean);
  const models = configured?.length ? configured : ["nvidia/nemotron-3.5-super-vl:free"];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  let stage: "request" | "response-json" | "validation" = "request";
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST", signal: controller.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ models, stream: false, reasoning: { enabled: false }, max_tokens: 6000, messages: [
        { role: "system", content: `${KIDS_CPC_GCPI_PROMPT}\nResponde únicamente con JSON válido: {"titulo":"...","bloques":[{"nombre":"","contenido":"...","pausa":"parrafo","enfasis":[]}]}. Cada bloque debe tener contenido legible y completo. Sin texto fuera del JSON.` },
        { role: "user", content: `Pregunta o contenido del niño:\n${content}` },
      ] }),
    });
    if (!response.ok) {
      console.error("KIDS_OPENROUTER_HTTP", { status: response.status });
      if (response.status === 401 || response.status === 403) return { ok: false, error: "La clave de OpenRouter no es válida." };
      if (response.status === 402) return { ok: false, error: "La cuenta de OpenRouter no tiene saldo." };
      if (response.status === 429) return { ok: false, error: "Se alcanzó el límite de OpenRouter." };
      if (response.status === 404) return { ok: false, error: "El modelo no está disponible. Revisa OPENROUTER_MODELS." };
      return { ok: false, error: `OpenRouter devolvió HTTP ${response.status}.` };
    }
    stage = "response-json";
    const payload: unknown = await response.json();
    stage = "validation";
    const responseContent = parseKidsOpenRouterResponse(payload);
    if (!responseContent.ok) {
      console.error("KIDS_RESPONSE_CONTENT", { reason: responseContent.reason, finishReason: responseContent.finishReason ?? "unknown" });
      if (responseContent.reason === "unexpected") return { ok: false, error: "OpenRouter devolvió una respuesta inesperada." };
      if (responseContent.reason === "truncated") return { ok: false, error: "El modelo alcanzó el límite de salida. Prueba otro modelo." };
      if (responseContent.reason === "filtered") return { ok: false, error: "OpenRouter filtró la respuesta. Prueba otro modelo." };
      if (responseContent.reason === "tool-call") return { ok: false, error: "El modelo intentó usar una herramienta. Prueba otro modelo." };
      return { ok: false, error: "El modelo no entregó texto. Prueba otro modelo en OPENROUTER_MODELS." };
    }
    const parsed = parseKidsExplanation(responseContent.text);
    const normalized = normalizeKidsOutput(parsed);
    const quality = validateKidsCpcGcpi(normalized.value);
    if (!quality.ok) {
      console.error("KIDS_INVALID_OUTPUT", {
        issues: quality.issues,
        diagnostics: quality.diagnostics,
        parseStatus: parsed === null ? "invalid_json_or_extraction" : "parsed",
        finishReason: responseContent.finishReason ?? "unknown",
      });
      return { ok: false, error: "El modelo entregó una explicación incompleta o sin formato válido." };
    }
    if (normalized.droppedEmphasis || normalized.receivedTypes.some((type) => type !== "object")) {
      console.error("KIDS_EMPHASIS_NORMALIZED", {
        dropped: normalized.droppedEmphasis,
        receivedTypes: normalized.receivedTypes,
      });
    }
    const result = normalizeExplanation(normalized.value);
    if (!result) return { ok: false, error: "No se pudo mostrar la explicación." };
    return { ok: true, result, truncated: false };
  } catch (error) {
    console.error("KIDS_CPC_GCPI_DIAGNOSTIC", { stage, aborted: controller.signal.aborted, ...safeFailure(error) });
    return { ok: false, error: controller.signal.aborted ? "La generación superó los 90 segundos." : `Falló la conexión con OpenRouter (etapa: ${stage}).` };
  } finally { clearTimeout(timer); }
}


