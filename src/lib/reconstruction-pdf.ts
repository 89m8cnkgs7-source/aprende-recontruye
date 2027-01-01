import type { PDFFont, PDFPage, PDFImage, RGB } from "pdf-lib";

import type { Reconstruction } from "./reconstruct.shared";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 54;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const BLUE = "#073b79";
const STEP_BLUE = "#14579d";
const RED = "#e53935";
const INK = "#102344";
const CARD = "#f6f2ff";
const TONES = ["#ffe37b", "#a8e5ff", "#d9c2ff"];

type Emphasis = { texto: string; peso: "medium" | "semibold" | "bold" };

function clean(text: string): string {
  return text.replace(/\r/g, "").replace(/\t/g, "    ");
}

function hex(rgb: (red: number, green: number, blue: number) => RGB, value: string): RGB {
  const raw = value.replace("#", "");
  return rgb(
    parseInt(raw.slice(0, 2), 16) / 255,
    parseInt(raw.slice(2, 4), 16) / 255,
    parseInt(raw.slice(4, 6), 16) / 255,
  );
}

function charWidth(font: PDFFont, fallback: PDFFont, char: string, size: number): number {
  const width = font.widthOfTextAtSize(char, size);
  return width > 0 ? width : fallback.widthOfTextAtSize(char, size);
}

function textWidth(text: string, font: PDFFont, fallback: PDFFont, size: number): number {
  return Array.from(text).reduce((sum, char) => sum + charWidth(font, fallback, char, size), 0);
}

function wrap(
  text: string,
  font: PDFFont,
  fallback: PDFFont,
  size: number,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  for (const paragraph of clean(text).split("\n")) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let line = "";
    for (let word of words) {
      while (textWidth(word, font, fallback, size) > maxWidth && Array.from(word).length > 1) {
        let cut = Array.from(word).length - 1;
        while (
          cut > 1 &&
          textWidth(Array.from(word).slice(0, cut).join(""), font, fallback, size) > maxWidth
        )
          cut--;
        const chars = Array.from(word);
        if (line) lines.push(line);
        lines.push(chars.slice(0, cut).join(""));
        word = chars.slice(cut).join("");
        line = "";
      }
      const candidate = line ? `${line} ${word}` : word;
      if (textWidth(candidate, font, fallback, size) <= maxWidth) line = candidate;
      else {
        if (line) lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

function drawFallback(
  page: PDFPage,
  text: string,
  font: PDFFont,
  fallback: PDFFont,
  size: number,
  color: RGB,
  x: number,
  y: number,
) {
  let cursor = x;
  let normal = "";
  const flush = () => {
    if (!normal) return;
    page.drawText(normal, { x: cursor, y, size, font, color });
    cursor += textWidth(normal, font, fallback, size);
    normal = "";
  };
  for (const char of Array.from(text)) {
    if (font.widthOfTextAtSize(char, size) > 0) normal += char;
    else {
      flush();
      page.drawText(char, { x: cursor, y, size, font: fallback, color });
      cursor += fallback.widthOfTextAtSize(char, size);
    }
  }
  flush();
}

function roundedRectPath(width: number, height: number, radius: number): string {
  const r = Math.min(radius, width / 2, height / 2);
  return `M ${r} 0 H ${width - r} A ${r} ${r} 0 0 1 ${width} ${r} V ${height - r} A ${r} ${r} 0 0 1 ${width - r} ${height} H ${r} A ${r} ${r} 0 0 1 0 ${height - r} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`;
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

export async function buildReconstructionPdf(
  result: Reconstruction,
  options?: { displayQuestion?: string; opening?: string; generatedImage?: string | null },
): Promise<Blob> {
  const [{ PDFDocument, rgb }, fontkit, sans, bold, mono, fredokaRegularUrl, fredokaBoldUrl] =
    await Promise.all([
      import("pdf-lib"),
      import("@pdf-lib/fontkit"),
      import("dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url"),
      import("dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url"),
      import("dejavu-fonts-ttf/ttf/DejaVuSansMono.ttf?url"),
      import("../assets/fonts/Fredoka-Regular.ttf?url"),
      import("../assets/fonts/Fredoka-Bold.ttf?url"),
    ]);
  const load = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`font ${response.status}`);
    return response.arrayBuffer();
  };
  const loadOptional = async (url: string) => {
    try {
      return await load(url);
    } catch {
      return undefined;
    }
  };
  const [sansBytes, boldBytes, monoBytes, fredokaRegularBytes, fredokaBoldBytes] =
    await Promise.all([
      load(sans.default),
      load(bold.default),
      load(mono.default),
      loadOptional(fredokaRegularUrl.default),
      loadOptional(fredokaBoldUrl.default),
    ]);

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit.default);
  const title = options?.displayQuestion ?? result.titulo;
  doc.setTitle(title);
  doc.setCreator("APRENDE");
  const fontSans = await doc.embedFont(sansBytes, { subset: true });
  const fontBold = await doc.embedFont(boldBytes, { subset: true });
  const fontMono = await doc.embedFont(monoBytes, { subset: true });
  const fontFredoka = fredokaRegularBytes
    ? await doc.embedFont(fredokaRegularBytes, { subset: true })
    : fontSans;
  const fontFredokaBold = fredokaBoldBytes
    ? await doc.embedFont(fredokaBoldBytes, { subset: true })
    : fontBold;

  const ink = hex(rgb, INK);
  const body = hex(rgb, "#16233a");
  const white = hex(rgb, "#ffffff");
  const blue = hex(rgb, BLUE);
  const stepBlue = hex(rgb, STEP_BLUE);
  const red = hex(rgb, RED);
  const card = hex(rgb, CARD);
  const softBorder = hex(rgb, "#ddd1f5");
  const lavender = hex(rgb, "#e9d5ff");
  const toneColors = TONES.map((tone) => hex(rgb, tone));
  let generatedImage;
  if (options?.generatedImage?.startsWith("data:image/png;base64,")) {
    try {
      const raw = options.generatedImage.slice("data:image/png;base64,".length);
      const bytes = Uint8Array.from(atob(raw), (char) => char.charCodeAt(0));
      generatedImage = await doc.embedPng(bytes);
    } catch {
      generatedImage = undefined;
    }
  }
  let avatar;
  try {
    const response = await fetch("/assets/kids/kids-explorer-pointing.png");
    if (response.ok) avatar = await doc.embedPng(await response.arrayBuffer());
  } catch {
    avatar = undefined;
  }
  let bookImage: PDFImage | undefined;
  try {
    const response = await fetch("/assets/kids/kids-book-red.png");
    if (response.ok) bookImage = await doc.embedPng(await response.arrayBuffer());
  } catch {
    bookImage = undefined;
  }

  let page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = 0;
  const drawBrand = (target: PDFPage, top: number) => {
    const bookX = MARGIN;
    const bookY = top - 23;
    if (bookImage) {
      const height = 27;
      const width = (bookImage.width / bookImage.height) * height;
      target.drawImage(bookImage, { x: bookX, y: bookY - 2, width, height });
    } else {
      target.drawSvgPath("M0 5 C7 1 14 1 20 5 V28 C14 24 7 24 0 28 Z", {
        x: bookX,
        y: bookY,
        scale: 0.7,
        color: red,
      });
      target.drawSvgPath("M2 7 C8 4 14 4 18 7 V24 C13 21 8 21 2 24 Z", {
        x: bookX,
        y: bookY,
        scale: 0.7,
        color: white,
      });
      target.drawSvgPath("M20 5 V28", {
        x: bookX,
        y: bookY,
        scale: 0.7,
        borderColor: red,
        borderWidth: 1.2,
      });
    }
    drawFallback(target, "APRENDE", fontFredokaBold, fontBold, 12, white, bookX + 24, top - 18);
    let x = bookX + 78;
    const kidsColors = [
      hex(rgb, "#ffd64d"),
      hex(rgb, "#a8e5ff"),
      hex(rgb, "#ff8f67"),
      hex(rgb, "#8be0a3"),
    ];
    for (const [i, letter] of Array.from("Kids").entries()) {
      drawFallback(
        target,
        letter,
        fontFredokaBold,
        fontBold,
        12,
        kidsColors[i] ?? white,
        x,
        top - 18,
      );
      x += textWidth(letter, fontFredokaBold, fontBold, 12);
    }
  };
  const drawHeader = (target: PDFPage, withTitle: boolean) => {
    target.drawRectangle({ x: 0, y: PAGE_HEIGHT - 86, width: PAGE_WIDTH, height: 86, color: blue });
    drawBrand(target, PAGE_HEIGHT - 27);
    if (withTitle) {
      const lines = wrap(title, fontFredokaBold, fontBold, 18, CONTENT_WIDTH);
      let titleY = PAGE_HEIGHT - 56;
      for (const line of lines.slice(0, 2)) {
        const width = textWidth(line, fontFredokaBold, fontBold, 18);
        drawFallback(
          target,
          line,
          fontFredokaBold,
          fontBold,
          18,
          white,
          (PAGE_WIDTH - width) / 2,
          titleY,
        );
        titleY -= 22;
      }
    }
  };
  const drawCard = (target: PDFPage) => {
    target.drawSvgPath(roundedRectPath(CONTENT_WIDTH + 20, PAGE_HEIGHT - 108 - MARGIN, 22), {
      x: MARGIN - 10,
      y: MARGIN,
      color: card,
      borderColor: softBorder,
      borderWidth: 0.8,
    });
  };
  const addPage = (withTitle: boolean) => {
    page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    drawHeader(page, withTitle);
    drawCard(page);
    y = PAGE_HEIGHT - 108;
  };
  addPage(true);

  const room = (height: number) => {
    if (y - height < MARGIN) addPage(false);
  };
  const write = (
    text: string,
    font: PDFFont,
    fallback: PDFFont,
    size: number,
    color: RGB,
    lineHeight: number,
    x = MARGIN,
  ) => {
    room(lineHeight);
    y -= lineHeight;
    drawFallback(page, text, font, fallback, size, color, x, y + (lineHeight - size) / 2);
  };

  if (options?.opening) {
    const openingLines = wrap(options.opening, fontFredokaBold, fontBold, 14, CONTENT_WIDTH - 24);
    const height = Math.max(58, openingLines.length * 20 + 24);
    room(height);
    y -= height;
    page.drawSvgPath(roundedRectPath(CONTENT_WIDTH, height, 16), {
      x: MARGIN,
      y,
      color: white,
      borderColor: softBorder,
      borderWidth: 0.8,
    });
    let openingY = y + height - 22;
    for (const line of openingLines) {
      drawFallback(page, line, fontFredokaBold, fontBold, 14, ink, MARGIN + 12, openingY);
      openingY -= 20;
    }
  }
  if (generatedImage) {
    room(170);
    const height = 145;
    const width = Math.min(CONTENT_WIDTH, (generatedImage.width / generatedImage.height) * height);
    y -= height;
    page.drawImage(generatedImage, {
      x: MARGIN + (CONTENT_WIDTH - width) / 2,
      y,
      width,
      height,
    });
  }

  let stepNumber = 0;
  let toneIndex = 0;
  for (const block of result.bloques) {
    const isDiagram = block.tipo === "diagrama";
    const lines = isDiagram
      ? clean(block.contenido).split("\n")
      : wrap(block.contenido, fontFredoka, fontSans, 11.5, CONTENT_WIDTH - 24);
    const blockHeight = (block.nombre.trim() ? 24 : 0) + lines.length * (isDiagram ? 13 : 18) + 26;
    room(blockHeight);
    y -= 10;
    if (!isDiagram) {
      stepNumber++;
      page.drawCircle({ x: MARGIN + 10, y: y + 5, size: 10, color: stepBlue });
      drawFallback(
        page,
        String(stepNumber),
        fontFredokaBold,
        fontBold,
        8,
        white,
        MARGIN + 7,
        y + 2,
      );
    }
    if (block.nombre.trim()) {
      write(block.nombre, fontFredokaBold, fontBold, 12, ink, 18, MARGIN + (isDiagram ? 0 : 28));
      y -= 2;
    }
    if (isDiagram) {
      const widest = Math.max(1, ...lines.map((line) => fontMono.widthOfTextAtSize(line, 9)));
      const size = Math.max(4.5, Math.min(9, (9 * (CONTENT_WIDTH - 24)) / widest));
      for (const line of lines)
        write(line, fontMono, fontMono, size, body, size * 1.35, MARGIN + 12);
    } else {
      for (const line of lines) {
        room(18);
        y -= 18;
        const lineY = y + 2;
        const matches = (block.enfasis ?? [])
          .flatMap((item) => {
            const positions: Array<{ start: number; end: number; item: Emphasis }> = [];
            let start = line.indexOf(item.texto);
            while (start >= 0 && item.texto) {
              positions.push({ start, end: start + item.texto.length, item });
              start = line.indexOf(item.texto, start + item.texto.length);
            }
            return positions;
          })
          .sort((a, b) => a.start - b.start || b.end - a.end);
        let cursor = 0;
        for (const match of matches) {
          if (match.start < cursor) continue;
          const prefix = line.slice(0, match.start);
          const matchWidth = textWidth(match.item.texto, fontFredoka, fontSans, 11.5);
          const x = MARGIN + 24 + textWidth(prefix, fontFredoka, fontSans, 11.5);
          page.drawRectangle({
            x,
            y: lineY - 2,
            width: matchWidth,
            height: 15,
            color: toneColors[toneIndex % 3] ?? white,
          });
          toneIndex++;
          cursor = match.end;
        }
        drawFallback(page, line, fontFredoka, fontSans, 11.5, body, MARGIN + 24, lineY);
      }
    }
    y -= 8;
  }

  room(110);
  y -= 10;
  const capsuleHeight = 74;
  page.drawSvgPath(roundedRectPath(CONTENT_WIDTH, capsuleHeight, 24), {
    x: MARGIN,
    y,
    color: lavender,
    borderColor: softBorder,
    borderWidth: 0.8,
  });
  if (avatar) {
    const width = 58;
    const height = 87;
    page.drawImage(avatar, {
      x: MARGIN + 8,
      y: y - 13,
      width,
      height,
    });
  }
  drawFallback(
    page,
    "¿Seguimos explorando?",
    fontFredokaBold,
    fontBold,
    13,
    ink,
    MARGIN + (avatar ? 78 : 16),
    y + 32,
  );

  const bytes = await doc.save();
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}

