/** Largest PDF read in the browser. */
export const MAX_PDF_BYTES = 20 * 1024 * 1024;
const MAX_PDF_PAGES = 80;
const MAX_PDF_CHARS = 200_000;

export type PdfText = { text: string; pages: number };

/**
 * Reads a PDF's text in the browser. pdfjs is browser-only, so it is imported here,
 * inside the call, and never at module scope. Call from an event handler only.
 */
export async function extractPdfText(file: File): Promise<PdfText> {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    const pages = doc.numPages;
    let text = "";
    for (let n = 1; n <= Math.min(pages, MAX_PDF_PAGES) && text.length < MAX_PDF_CHARS; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      for (const item of content.items) {
        if ("str" in item) text += item.str + (item.hasEOL ? "\n" : " ");
      }
      text += "\n\n";
    }
    return { text: text.replace(/[ \t]+/g, " ").trim(), pages };
  } finally {
    await task.destroy();
  }
}
