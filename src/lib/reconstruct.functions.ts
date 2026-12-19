import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { fetchPageText, reconstructSource } from "./reconstruct.server";
import type { ReconstructResult } from "./reconstruct.shared";

const inputSchema = z.discriminatedUnion("kind", [
  // Text extracted in the browser (pasted text or a PDF's pages).
  z.object({ kind: z.literal("text"), text: z.string().trim().min(1).max(400_000) }),
  z.object({ kind: z.literal("link"), url: z.string().trim().min(1).max(2_000) }),
  z.object({ kind: z.literal("search"), query: z.string().trim().min(1).max(500) }),
]);

export const reconstruct = createServerFn({ method: "POST" })
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data }): Promise<ReconstructResult> => {
    if (data.kind === "text") return reconstructSource(data.text);
    if (data.kind === "search") {
      return reconstructSource(
        `Consulta sobre un tema, no un documento fuente. Explica desde tu conocimiento disponible; no afirmes haber buscado en internet y señala la incertidumbre cuando corresponda.\n\nTema o pregunta:\n${data.query}`,
      );
    }

    const page = await fetchPageText(data.url);
    if (!page.ok) return { ok: false, error: page.error };
    return reconstructSource(page.text);
  });
