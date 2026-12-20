import { z } from "zod";

export const MAX_SOURCE_CHARS = 60_000;

const emphasisSchema = z.object({
  texto: z.string(),
  peso: z.enum(["medium", "semibold", "bold"]),
});

const blockSchema = z.object({
  nombre: z.string(),
  tipo: z.enum(["texto", "diagrama"]),
  contenido: z.string(),
  conceptos: z.array(z.string()).optional(),
  relaciones: z.array(z.string()).optional(),
  ejemplos: z.array(z.string()).optional(),
  comparaciones: z.array(z.string()).optional(),
  secuencias: z.array(z.string()).optional(),
  advertencias: z.array(z.string()).optional(),
  fuentes: z.array(z.string()).optional(),
  pausa: z.enum(["ninguna", "parrafo", "unidad", "seccion"]).optional(),
  enfasis: z.array(emphasisSchema).optional(),
});

export const reconstructionSchema = z.object({
  titulo: z.string(),
  bloques: z.array(blockSchema).min(1),
});

export type Reconstruction = z.infer<typeof reconstructionSchema>;

export type ReconstructResult =
  | { ok: true; result: Reconstruction; truncated: boolean }
  | { ok: false; error: string };

export type QualitySeverity = "critica" | "relevante" | "menor";

export type QualityDefect = {
  severity: QualitySeverity;
  code:
    | "MISSING_TITLE"
    | "NO_UNITS"
    | "EMPTY_UNIT"
    | "LONG_DIAGRAM_LINE"
    | "REPEATED_PARAGRAPH"
    | "SATURATED_PARAGRAPH"
    | "REPEATED_UNIT"
    | "EMPTY_PARAGRAPH"
    | "INVALID_EMPHASIS"
    | "DUPLICATE_EMPHASIS"
    | "EMPTY_METADATA"
        | "INVALID_PAUSE"
    | "MISSING_TRANSITION"
    | "FACTUAL_ERROR";
  message: string;
};

export type QualityGateResult = {
  passed: boolean;
  defects: QualityDefect[];
};
export type ComprehensionRequirement = {
  id: string;
  descripcion: string;
  tipo: "fundamento" | "relacion" | "mecanismo";
  obligatorio: boolean;
};

export type ComprehensionPlan = {
  objetivo: string;
  requisitos: ComprehensionRequirement[];
};
export const comprehensionPlanSchema = z.object({
  objetivo: z.string().min(1),
  requisitos: z.array(z.object({
    id: z.string().min(1),
    descripcion: z.string().min(1),
    tipo: z.enum(["fundamento", "relacion", "mecanismo"]),
    obligatorio: z.boolean(),
  })),
});
export type SemanticAssessment = {
  requirementId: string;
  fulfilled: boolean;
  evidence: string;
  explanation: string;
};
export function validateSemanticAssessment(
  plan: ComprehensionPlan,
  assessments: SemanticAssessment[],
  result?: Reconstruction,
): QualityGateResult {
  const defects: QualityDefect[] = [];

  for (const requirement of plan.requisitos) {
    if (!requirement.obligatorio) continue;

    const assessment = assessments.find(
      (item) => item.requirementId === requirement.id,
    );

    if (
  !assessment ||
  !assessment.fulfilled ||
  !assessment.evidence.trim() ||
  !assessment.explanation.trim()
) {
      defects.push({
        severity: "relevante",
        code: "MISSING_TRANSITION",
        message: `Requisito no satisfecho: ${requirement.descripcion}`,
      });
    }
  }
  if (result) {
    const content = result.bloques
      .map((block) => block.contenido)
      .join("\n\n");

    for (const assessment of assessments) {
      if (
        assessment.fulfilled &&
        assessment.evidence.trim() &&
        !content.includes(assessment.evidence.trim())
      ) {
        defects.push({
          severity: "relevante",
          code: "MISSING_TRANSITION",
          message: `La evidencia del requisito ${assessment.requirementId} no aparece en la explicación.`,
        });
      }
    }
  }
  return {
    passed: defects.length === 0,
    defects,
  };
}
export const QUALITY_LIMITS = {
  maxDiagramLineChars: 40,
  maxParagraphChars: 1_200,
  maxControlledCorrections: 2,
  openRouterTimeoutMs: 90_000,
} as const;

const normalizeParagraph = (text: string): string =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

export function validateReconstruction(
  result: Reconstruction,
): QualityGateResult {
  const defects: QualityDefect[] = [];

  const add = (
    severity: QualitySeverity,
    code: QualityDefect["code"],
    message: string,
  ) => {
    defects.push({ severity, code, message });
  };

  if (!result.titulo.trim()) {
    add("critica", "MISSING_TITLE", "El título está vacío.");
  }

  if (!result.bloques.length) {
    add("critica", "NO_UNITS", "No existen unidades de comprensión.");
  }

  const seenParagraphs = new Set<string>();
  const seenUnits = new Set<string>();

  result.bloques.forEach((block, index) => {
    const unit = index + 1;
    const content = block.contenido.trim();

    if (!content) {
      add("critica", "EMPTY_UNIT", `La unidad ${unit} está vacía.`);
      return;
    }

    const unitKey = normalizeParagraph(content);

    if (unitKey.length >= 30 && seenUnits.has(unitKey)) {
      add(
        "relevante",
        "REPEATED_UNIT",
        `La unidad ${unit} repite contenido de otra unidad.`,
      );
    }
    seenUnits.add(unitKey);

    if (block.tipo === "diagrama") {
      const longLine = content
        .replace(/\r/g, "")
        .split("\n")
        .some(
          (line) =>
            Array.from(line).length >
            QUALITY_LIMITS.maxDiagramLineChars,
        );

      if (longLine) {
        add(
          "relevante",
          "LONG_DIAGRAM_LINE",
          `El diagrama de la unidad ${unit} es demasiado ancho.`,
        );
      }
    }

    const paragraphs = content.split(/\n\s*\n/);

    paragraphs.forEach((paragraph) => {
      const normalized = normalizeParagraph(paragraph);

      if (!normalized) {
        add(
          "menor",
          "EMPTY_PARAGRAPH",
          `La unidad ${unit} contiene un párrafo vacío.`,
        );
        return;
      }

      if (paragraph.length > QUALITY_LIMITS.maxParagraphChars) {
        add(
          "relevante",
          "SATURATED_PARAGRAPH",
          `La unidad ${unit} contiene un párrafo excesivamente largo.`,
        );
      }

      if (normalized.length >= 20 && seenParagraphs.has(normalized)) {
        add(
          "relevante",
          "REPEATED_PARAGRAPH",
          `La unidad ${unit} repite un párrafo anterior.`,
        );
      }

      seenParagraphs.add(normalized);
    });

    const seenEmphasis = new Set<string>();

    for (const emphasis of block.enfasis ?? []) {
      const key = normalizeParagraph(emphasis.texto);

      if (!key || !content.includes(emphasis.texto)) {
        add(
          "relevante",
          "INVALID_EMPHASIS",
          `La unidad ${unit} contiene un énfasis que no coincide con el texto.`,
        );
      }

      if (key && seenEmphasis.has(key)) {
        add(
          "menor",
          "DUPLICATE_EMPHASIS",
          `La unidad ${unit} repite un énfasis.`,
        );
      }

      seenEmphasis.add(key);
    }

    const metadata = [
      block.conceptos,
      block.relaciones,
      block.ejemplos,
      block.comparaciones,
      block.secuencias,
      block.advertencias,
      block.fuentes,
    ];

    if (metadata.some((items) => items?.some((item) => !item.trim()))) {
      add(
        "relevante",
        "EMPTY_METADATA",
        `La unidad ${unit} contiene metadatos vacíos.`,
      );
    }

    if (
      index === result.bloques.length - 1 &&
      block.pausa === "seccion"
    ) {
      add(
        "menor",
        "INVALID_PAUSE",
        "La última unidad no necesita una pausa de sección posterior.",
      );
    }
  });
// Comprobar metadatos de continuidad entre unidades
for (let i = 1; i < result.bloques.length; i++) {
  const anterior = result.bloques[i - 1];
  const actual = result.bloques[i];

  if (!anterior || !actual) continue;

  const relaciones = actual.relaciones ?? [];
  const secuencias = actual.secuencias ?? [];

  if (
    relaciones.length === 0 &&
    secuencias.length === 0 &&
    actual.nombre.trim() !== ""
  ) {
    defects.push({
      severity: "menor",
      code: "MISSING_TRANSITION",
      message: `La unidad ${i + 1} no declara relaciones ni secuencias con el desarrollo anterior.`,
    });
  }
}
  return {
    passed: !defects.some(
      (defect) =>
        defect.severity === "critica" ||
        defect.severity === "relevante",
    ),
    defects,
  };
}

export function buildCorrectionInstruction(
  defects: QualityDefect[],
): string {
  return [
    "Corrige localmente únicamente los defectos identificados.",
    "Conserva el significado y los fundamentos necesarios.",
    "No añadas apartados ni explicaciones sin función.",
    "No regeneres todo si basta una corrección localizada.",
    "Revisa las relaciones y la continuidad después de corregir.",
    "Devuelve el contrato JSON completo y válido.",
    ...defects.map(
      (defect) =>
        `- ${defect.severity.toUpperCase()}: ${defect.code}: ${defect.message}`,
    ),
  ].join("\n");
}

export type PublicUrlCheck =
  | { ok: true; url: URL }
  | { ok: false };

function isPrivateIpv4(host: string): boolean {
  const parts = host.split(".");

  if (
    parts.length !== 4 ||
    parts.some((part) => !/^\d{1,3}$/.test(part))
  ) {
    return false;
  }

  const numbers = parts.map(Number);

  if (numbers.some((number) => number > 255)) {
    return true;
  }

  const a = numbers[0] ?? 0;
const b = numbers[1] ?? 0;

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

export function checkPublicUrl(raw: string): PublicUrlCheck {
  let candidate = raw.trim();

  if (!candidate) return { ok: false };

  if (!/^[a-z][a-z0-9+.-]*:/i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let url: URL;

  try {
    url = new URL(candidate);
  } catch {
    return { ok: false };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false };
  }

  if (url.username || url.password) {
    return { ok: false };
  }

  const host = url.hostname.toLowerCase();

  if (host.startsWith("[")) return { ok: false };
  if (!host.includes(".")) return { ok: false };

  if (/\.(local|localhost|internal|lan|home|corp)$/.test(host)) {
    return { ok: false };
  }

  if (/^[\d.]+$/.test(host)) {
    if (host.split(".").length !== 4 || isPrivateIpv4(host)) {
      return { ok: false };
    }
  }

  if (/^0x/i.test(host)) return { ok: false };

  return { ok: true, url };
}
