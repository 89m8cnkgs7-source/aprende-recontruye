import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateKidsIllustration } from "./kids-illustration.server";

const inputSchema = z.object({
  title: z.string().trim().min(1).max(180),
  explanation: z.string().trim().min(1).max(1200),
});

// Server-side only: API credentials are never included in the client bundle.
// If the image model is not configured or generation fails, return null.
export const generateIllustration = createServerFn({ method: "POST" })
  .inputValidator((value) => inputSchema.parse(value))
  .handler(async ({ data }) => generateKidsIllustration(data));

export const isIllustrationConfigured = createServerFn({ method: "GET" }).handler(async () =>
  Boolean(process.env["KIDS_IMAGE_MODEL"]),
);
