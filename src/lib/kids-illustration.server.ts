// Illustration generation is deliberately opt-in. No API call occurs unless
// KIDS_IMAGE_MODEL is configured. Never expose the OpenRouter key to the browser.
const cache = new Map<string, string>();
const pending = new Map<string, Promise<string | null>>();
const MAX_CACHE = 32;

export type IllustrationInput = { title: string; explanation: string };

export async function generateKidsIllustration(input: IllustrationInput): Promise<string | null> {
  const key = process.env["OPENROUTER_API_KEY"];
  const model = process.env["KIDS_IMAGE_MODEL"];
  if (!key || !model) return null;
  const title = input.title.trim().slice(0, 180);
  const explanation = input.explanation.trim().slice(0, 1200);
  if (!title || !explanation) return null;
  const id = JSON.stringify([model, title, explanation]);
  const cached = cache.get(id);
  if (cached) return cached;
  const running = pending.get(id);
  if (running) return running;
  const task = (async () => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 45000);
      let response: Response;
      try {
        response = await fetch("https://openrouter.ai/api/v1/images", {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model,
            prompt: `Educational illustration for children aged 7-11. Topic: ${title}. Scientific mechanism: ${explanation}. Show the actual objects and causal relationships visually, as a clear, polished 2D educational drawing with simple colorful shapes, readable objects and arrows only when helpful. Vertical 4:5 composition, no text, no numbers, no logos, no lettering, no watermark, no people. Do not invent unrelated objects.`,
            n: 1,
            response_format: "b64_json",
          }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }
      if (!response.ok) return null;
      const body: unknown = await response.json();
      if (!body || typeof body !== "object" || !("data" in body)) return null;
      const data = (body as { data?: Array<{ b64_json?: unknown }> }).data;
      const raw = data?.[0]?.b64_json;
      if (
        typeof raw !== "string" ||
        !raw ||
        raw.length > 12_000_000 ||
        !/^[A-Za-z0-9+/=]+$/.test(raw)
      )
        return null;
      const image = `data:image/png;base64,${raw}`;
      if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value ?? "");
      cache.set(id, image);
      return image;
    } catch (cause) {
      console.error("Kids illustration generation failed", cause);
      return null;
    }
  })();
  pending.set(id, task);
  try {
    return await task;
  } finally {
    pending.delete(id);
  }
}
