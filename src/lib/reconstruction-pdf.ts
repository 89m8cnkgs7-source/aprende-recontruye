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
export async function buildReconstructionPdf(
  result: Reconstruction,
  options?: { displayQuestion?: string; opening?: string; generatedImage?: string | null },
): Promise<Blob> {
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
  const title = options?.displayQuestion ?? result.titulo;
  doc.setTitle(title);
  doc.setCreator("APRENDE");
  const fontSans = await doc.embedFont(sansBytes, { subset: true });
  const fontBold = await doc.embedFont(boldBytes, { subset: true });
  const fontMono = await doc.embedFont(monoBytes, { subset: true });

  const ink = rgb(0.08, 0.08, 0.08);
  const body = rgb(0.2, 0.2, 0.2);
  const soft = rgb(0.5, 0.5, 0.5);
  const rule = rgb(0.85, 0.85, 0.85);
  const blue = rgb(0.03, 0.23, 0.47);
  const card = rgb(0.96, 0.95, 1);
  let embeddedImage;
  if (options?.generatedImage?.startsWith("data:image/png;base64,")) {
    try {
      const raw = options.generatedImage.slice("data:image/png;base64,".length);
      const bytes = Uint8Array.from(atob(raw), (char) => char.charCodeAt(0));
      embeddedImage = await doc.embedPng(bytes);
    } catch {
      embeddedImage = undefined;
    }
  }

  let page: PDFPage = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - 30;
  page.drawRectangle({ x: 0, y: PAGE_HEIGHT - 86, width: PAGE_WIDTH, height: 86, color: blue });
  page.drawText("A P R E N D E  K I D S", {
    x: MARGIN,
    y: PAGE_HEIGHT - 35,
    size: 10,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  y = PAGE_HEIGHT - 105;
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

  for (const line of wrap(title, fontBold, 22, CONTENT_WIDTH)) {
    const width = fontBold.widthOfTextAtSize(line, 22);
    room(29);
    y -= 29;
    page.drawText(line, {
      x: (PAGE_WIDTH - width) / 2,
      y: y + 3.5,
      size: 22,
      font: fontBold,
      color: ink,
    });
  }
  if (options?.opening) {
    room(70);
    const openingLines = wrap(options.opening, fontBold, 14, CONTENT_WIDTH - 24);
    const height = Math.max(58, openingLines.length * 20 + 24);
    y -= height;
    page.drawRectangle({
      x: MARGIN,
      y,
      width: CONTENT_WIDTH,
      height,
      color: card,
      borderColor: rgb(0.82, 0.78, 0.93),
      borderWidth: 0.8,
    });
    let openingY = y + height - 22;
    for (const line of openingLines) {
      page.drawText(line, { x: MARGIN + 12, y: openingY, size: 14, font: fontBold, color: ink });
      openingY -= 20;
    }
  }
  if (embeddedImage) {
    room(180);
    const imageHeight = 150;
    const imageWidth = Math.min(
      CONTENT_WIDTH,
      (embeddedImage.width / embeddedImage.height) * imageHeight,
    );
    y -= imageHeight;
    page.drawImage(embeddedImage, {
      x: MARGIN + (CONTENT_WIDTH - imageWidth) / 2,
      y,
      width: imageWidth,
      height: imageHeight,
    });
  }

  let stepNumber = 0;
  for (const bloque of result.bloques) {
    room(70);
    y -= 12;
    page.drawLine({
      start: { x: MARGIN, y },
      end: { x: PAGE_WIDTH - MARGIN, y },
      thickness: 0.6,
      color: rule,
    });
    y -= 8;
    if (bloque.tipo !== "diagrama") {
      stepNumber++;
      page.drawCircle({ x: MARGIN + 10, y: y + 5, size: 10, color: blue });
      page.drawText(String(stepNumber), {
        x: MARGIN + 7,
        y: y + 2,
        size: 8,
        font: fontBold,
        color: rgb(1, 1, 1),
      });
    }
    if (bloque.nombre.trim() !== "") {
      write(bloque.nombre, fontBold, 11.5, ink, 16);
      y -= 4;
    }

    if (bloque.tipo === "diagrama") {
      const lines = clean(bloque.contenido).split("\n");
      const widest = Math.max(1, ...lines.map((line) => fontMono.widthOfTextAtSize(line, 9)));
      const size = Math.max(4.5, Math.min(9, (9 * (CONTENT_WIDTH - 12)) / widest));
      for (const line of lines) write(line, fontMono, size, body, size * 1.35, MARGIN + 12);
    } else {
      for (const line of wrap(bloque.contenido, fontSans, 11.5, CONTENT_WIDTH)) {
        if (line === "") y -= 10;
        else write(line, fontSans, 11.5, body, 17);
      }
    }
  }

  const bytes = await doc.save();
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}
