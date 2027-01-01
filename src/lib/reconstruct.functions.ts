import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { reconstructSource } from "./reconstruct.server";
import { MAX_INPUT_CHARS, type ReconstructResult } from "./reconstruct.shared";

export const reconstructionInputSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("text"), text: z.string().trim().min(1).max(MAX_INPUT_CHARS) }),
  z.object({ kind: z.literal("search"), query: z.string().trim().min(1).max(500) }),
]);

export const reconstruct = createServerFn({ method: "POST" })
  .inputValidator((data) => reconstructionInputSchema.parse(data))
  .handler(async ({ data }): Promise<ReconstructResult> => {
    if (data.kind === "text") return reconstructSource(data.text);
    return reconstructSource(
      `Consulta sobre un tema, no un documento fuente. Explica desde tu conocimiento disponible; no afirmes haber buscado en internet y señala la incertidumbre cuando corresponda.\n\nTema o pregunta:\n${data.query}`,
    );
  });
