import type { Reconstruction } from "./reconstruct.shared";

export type Emphasis = { texto: string; peso: "medium" | "semibold" | "bold" };
type Block = {
  nombre: string;
  contenido: string;
  tipo?: string;
  enfasis?: Emphasis[];
};
export type ResultSummaryStep = {
  title: string;
  paragraphs: string[];
  paragraphEmphasis?: Array<Emphasis[] | undefined>;
};

function brief(text: string): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  const sentence = normalized.match(/^.+?[.!?](?=\s|$)/);
  return sentence ? sentence[0] : normalized.slice(0, 180) + (normalized.length > 180 ? "…" : "");
}

function isMetaClosing(block: Block): boolean {
  return /alcance.*incertidumbres/i.test(block.nombre);
}

export function buildResultSummary(result: Reconstruction, opening: string): ResultSummaryStep[] {
  const narrative = result.bloques.filter(
    (block) => block.tipo !== "diagrama" && block.contenido.trim() && !isMetaClosing({ nombre: block.nombre, contenido: block.contenido, tipo: block.tipo, ...(block.enfasis ? { enfasis: block.enfasis } : {}) }),
  );
  const first = narrative[0];
  const cleanFirst =
    first && opening && first.contenido.trim().startsWith(opening)
      ? first.contenido.trim().slice(opening.length).trim()
      : (first?.contenido ?? "");
  const items = narrative.flatMap((block, index) => {
    const content = index === 0 ? cleanFirst : block.contenido;
    const text = brief(content);
    if (!text) return [];
    const emphasis = block.enfasis?.filter((item) => text.includes(item.texto));
    return [{ text, emphasis }];
  });
  const paragraphs = items.map((item) => item.text);
  const steps: ResultSummaryStep[] = [];
  const groupSize = Math.max(1, Math.ceil(paragraphs.length / 3));
  for (let index = 0; index < paragraphs.length; index += groupSize) {
    const block = narrative[Math.floor(index / groupSize)];
    steps.push({
      title: block?.nombre.trim() || `Paso ${steps.length + 1}`,
      paragraphs: paragraphs.slice(index, index + groupSize),
      paragraphEmphasis: items
        .slice(index, index + groupSize)
        .map((item) => (item.emphasis?.length ? item.emphasis : undefined)),
    });
  }
  return steps;
}

export function buildResultText({
  displayQuestion,
  result,
  opening,
}: {
  displayQuestion: string;
  result: Reconstruction;
  opening: string;
}) {
  const summary = buildResultSummary(result, opening);
  const summaryText = summary
    .map((step, index) => `Paso ${index + 1}: ${step.title}\n${step.paragraphs.join("\n")}`)
    .join("\n\n");
  const fullText = result.bloques
    .filter((block) => block.contenido.trim())
    .map((block) => `${block.nombre.trim()}\n${block.contenido.trim()}`.trim())
    .join("\n\n");
  return [displayQuestion, opening, summaryText, "Explicación completa", fullText]
    .filter(Boolean)
    .join("\n\n");
}

