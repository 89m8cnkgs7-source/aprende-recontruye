import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { fetchPageText, reconstructSource } from "./reconstruct.server";
import type { ReconstructResult } from "./reconstruct.shared";

const inputSchema = z.discriminatedUnion("kind", [
  // Text extracted in the browser (pasted text or a PDF's pages).
  z.object({ kind: z.literal("text"), text: z.string().trim().min(1).max(400_000) }),
  z.object({ kind: z.literal("link"), url: z.string().trim().min(1).max(2_000) }),
  // A topic or question answered from the engine's own knowledge.
  z.object({ kind: z.literal("search"), query: z.string().trim().min(1).max(500) }),
]);

export const reconstruct = createServerFn({ method: "POST" })
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data }): Promise<ReconstructResult> => {
    if (data.kind === "text") return reconstructSource(data.text);
    if (data.kind === "search") return reconstructSource(data.query, "topic");

    const page = await fetchPageText(data.url);
    if (!page.ok) return { ok: false, error: page.error };
    return reconstructSource(page.text);
  });
