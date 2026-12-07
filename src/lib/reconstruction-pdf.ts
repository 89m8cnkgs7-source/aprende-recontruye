import type { PDFFont, PDFPage, RGB } from "pdf-lib";

import type { Reconstruction } from "./reconstruct.shared";

const PAGE_WIDTH = 595.28; // A4
const PAGE_HEIGHT = 841.89;
const MARGIN = 54;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

function clean(text: string): string {
  return text.replace(/\r/g, "").replace(/\t/g, "    ");
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of clean(text).split("\n")) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let line = "";
    for (let word of words) {
      // A single word wider than the page is cut by characters.
      while (font.widthOfTextAtSize(word, size) > maxWidth && word.length > 1) {
        let cut = word.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(word.slice(0, cut), size) > maxWidth) cut--;
        if (line !== "") lines.push(line);
        lines.push(word.slice(0, cut));
        line = "";
        word = word.slice(cut);
      }
      const candidate = line === "" ? word : `${line} ${word}`;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        line = candidate;
      } else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

export function pdfFileName(title: string): string {
  const slug = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `aprende-${slug === "" ? "reconstruccion" : slug}.pdf`;
}

/**
 * Builds the result as a real-text PDF in the browser. Fonts are embedded because the
 * standard PDF fonts have no arrows or box characters, which the engine's diagrams use.
 * Browser-only: everything heavy is imported here, inside the call.
 */
export async function buildReconstructionPdf(result: Reconstruction): Promise<Blob> {
  const [{ PDFDocument, rgb }, fontkit, sans, bold, mono] = await Promise.all([
    import("pdf-lib"),
    import("@pdf-lib/fontkit"),
    import("dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url"),
    import("dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url"),
    import("dejavu-fonts-ttf/ttf/DejaVuSansMono.ttf?url"),
  ]);
  const load = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`font ${response.status}`);
    return response.arrayBuffer();
  };
  const [sansBytes, boldBytes, monoBytes] = await Promise.all([
    load(sans.default),
    load(bold.default),
    load(mono.default),
  ]);

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit.default);
  doc.setTitle(result.titulo);
  doc.setCreator("APRENDE");
  const fontSans = await doc.embedFont(sansBytes, { subset: true });
  const fontBold = await doc.embedFont(boldBytes, { subset: true });
  const fontMono = await doc.embedFont(monoBytes, { subset: true });

  const ink = rgb(0.08, 0.08, 0.08);
  const body = rgb(0.2, 0.2, 0.2);
  const soft = rgb(0.5, 0.5, 0.5);
  const rule = rgb(0.85, 0.85, 0.85);

  let page: PDFPage = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;
  const room = (height: number) => {
    if (y - height < MARGIN) {
      page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = PAGE_HEIGHT - MARGIN;
    }
  };
  const write = (
    text: string,
    font: PDFFont,
    size: number,
    color: RGB,
    lineHeight: number,
    x = MARGIN,
  ) => {
    room(lineHeight);
    y -= lineHeight;
    if (text !== "") page.drawText(text, { x, y: y + (lineHeight - size) / 2, size, font, color });
  };

  write("A P R E N D E", fontBold, 8.5, soft, 14);
  y -= 10;
  for (const line of wrap(result.titulo, fontBold, 20, CONTENT_WIDTH)) {
    write(line, fontBold, 20, ink, 27);
  }

  for (const bloque of result.bloques) {
    room(70); // keep a block's name with its first lines
    y -= 12;
    page.drawLine({
      start: { x: MARGIN, y },
      end: { x: PAGE_WIDTH - MARGIN, y },
      thickness: 0.6,
      color: rule,
    });
    y -= 8;
    if (bloque.nombre.trim() !== "") {
      write(bloque.nombre.toUpperCase().split("").join(" "), fontBold, 7.5, soft, 13);
      y -= 3;
    }

    if (bloque.tipo === "diagrama") {
      const lines = clean(bloque.contenido).split("\n");
      const widest = Math.max(1, ...lines.map((line) => fontMono.widthOfTextAtSize(line, 9)));
      const size = Math.max(4.5, Math.min(9, (9 * (CONTENT_WIDTH - 12)) / widest));
      for (const line of lines) write(line, fontMono, size, body, size * 1.35, MARGIN + 12);
    } else {
      for (const line of wrap(bloque.contenido, fontSans, 10.5, CONTENT_WIDTH)) {
        if (line === "") y -= 5;
        else write(line, fontSans, 10.5, body, 14);
      }
    }
  }

  const bytes = await doc.save();
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}
