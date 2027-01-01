import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { reconstructKidsSource } from "./kids-cpc-gcpi.server";
import { MAX_INPUT_CHARS, type ReconstructResult } from "./reconstruct.shared";

// Esta rama experimental usa exclusivamente el motor Kids. No importa ENGINE 1.17.
export const reconstructionInputSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("text"), text: z.string().trim().min(1).max(MAX_INPUT_CHARS) }),
  z.object({ kind: z.literal("search"), query: z.string().trim().min(1).max(500) }),
]);

export const reconstruct = createServerFn({ method: "POST" })
  .inputValidator((data) => reconstructionInputSchema.parse(data))
  .handler(async ({ data }): Promise<ReconstructResult> => {
    if (data.kind === "text") return reconstructKidsSource(data.text);
    return reconstructKidsSource(`Pregunta sobre un tema, no un documento fuente. No afirmes haber consultado internet. Expresa la incertidumbre cuando corresponda.\n\n${data.query}`);
  });
