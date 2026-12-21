import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { reconstructSource } from "./reconstruct.server";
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

    // Fail closed: the existing fetchPageText uses unrestricted fetch. A URL
    // syntax check cannot prevent DNS rebinding or private destination access.
    // Re-enable links only after verified public egress is wired and tested.
    return {
      ok: false,
      error: "La lectura de enlaces está temporalmente deshabilitada por seguridad. Pega el texto o sube un PDF.",
    };
  });
