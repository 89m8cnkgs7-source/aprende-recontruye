import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { reconstructSource } from "./reconstruct.server";
import type { ReconstructResult } from "./reconstruct.shared";

const inputSchema = z.discriminatedUnion("kind", [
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

    // Fail closed: URL string checks alone cannot prevent DNS rebinding/SSRF.
    // Re-enable only after connection-level egress filtering is implemented and tested.
    return {
      ok: false,
      error: "La lectura directa de enlaces está temporalmente deshabilitada por seguridad. Copia el texto de la página y utiliza la opción Texto.",
    };
  });
