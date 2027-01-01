import type { Reconstruction } from "./reconstruct.shared";

export type Emphasis = { texto: string; peso: "medium" | "semibold" | "bold" };
export type ResultSummaryStep = {
  title: string;
  paragraphs: string[];
  paragraphEmphasis?: Array<Emphasis[] | undefined>;
};

export function buildResultSummary(result: Reconstruction, opening: string): ResultSummaryStep[] {
  const narrative = result.bloques.filter(
    (block) => block.tipo !== "diagrama" && block.contenido.trim(),
  );
  const first = narrative[0];
  const cleanFirst =
    first && opening && first.contenido.trim().startsWith(opening)
      ? first.contenido.trim().slice(opening.length).trim()
      : (first?.contenido ?? "");
  const blockGroups = narrative.map((block, index) => {
    const content = index === 0 ? cleanFirst : block.contenido;
    const paragraphs = content
      .trim()
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    return {
      title: block.nombre.trim() || `Paso ${index + 1}`,
      items: paragraphs.map((text) => ({
        text,
        emphasis: block.enfasis?.filter((item) => text.includes(item.texto)),
      })),
    };
  });
  const steps: ResultSummaryStep[] = [];
  const stepGroups =
    blockGroups.length <= 3
      ? blockGroups
      : [blockGroups[0]!, blockGroups[1]!, blockGroups.slice(2)];
  for (const group of stepGroups) {
    const groups = Array.isArray(group) ? group : [group];
    const items = groups.flatMap((item) => item.items);
    if (!items.length) continue;
    steps.push({
      title: groups[0]?.title || `Paso ${steps.length + 1}`,
      paragraphs: items.map((item) => item.text),
      paragraphEmphasis: items.map((item) =>
        item.emphasis?.length ? item.emphasis : undefined,
      ),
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

