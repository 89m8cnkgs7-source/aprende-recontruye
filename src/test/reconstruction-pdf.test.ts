import { describe, expect, it, vi } from "vitest";
import { buildReconstructionPdf } from "@/lib/reconstruction-pdf";

const mocks = vi.hoisted(() => {
  const font = { widthOfTextAtSize: () => 20 };
  const page = {
    drawText: vi.fn(),
    drawRectangle: vi.fn(),
    drawCircle: vi.fn(),
    drawImage: vi.fn(),
    drawLine: vi.fn(),
    drawSvgPath: vi.fn(),
  };
  const doc = {
    registerFontkit: vi.fn(),
    setTitle: vi.fn(),
    setCreator: vi.fn(),
    embedFont: vi.fn(async () => font),
    embedPng: vi.fn(async () => ({ width: 100, height: 100 })),
    addPage: vi.fn(() => page),
    save: vi.fn(async () => new Uint8Array([37, 80, 68, 70])),
  };
  return { doc, page, font };
});

vi.mock("pdf-lib", () => ({
  PDFDocument: { create: vi.fn(async () => mocks.doc) },
  rgb: vi.fn(() => ({ r: 0, g: 0, b: 0 })),
}));
vi.mock("@pdf-lib/fontkit", () => ({ default: {} }));
vi.mock("dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url", () => ({ default: "/sans.ttf" }));
vi.mock("dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url", () => ({ default: "/bold.ttf" }));
vi.mock("dejavu-fonts-ttf/ttf/DejaVuSansMono.ttf?url", () => ({ default: "/mono.ttf" }));

describe("APRENDE PDF", () => {
  it("generates a basic PDF using the visible question and optional image", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(new Uint8Array([1, 2, 3]).buffer)),
    );
    const blob = await buildReconstructionPdf(
      {
        titulo: "La lluvia",
        bloques: [{ nombre: "Inicio", tipo: "texto", contenido: "El agua se evapora." }],
      },
      {
        displayQuestion: "¿Por qué llueve?",
        opening: "El agua se evapora.",
        generatedImage: "data:image/png;base64,AA==",
      },
    );
    expect(blob.type).toBe("application/pdf");
    expect(mocks.doc.setTitle).toHaveBeenCalledWith("¿Por qué llueve?");
    expect(mocks.doc.embedPng).toHaveBeenCalled();
    expect(mocks.page.drawImage).toHaveBeenCalled();
  });
});
