<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- AI calls go straight to OpenRouter (`fetch` to its chat completions URL with `OPENROUTER_API_KEY`) in `src/lib/*.server.ts`, never through the Lovable AI Gateway; streamed and read to the end on the server. Why: the user does not want Lovable credits used, and buffered calls can outlast the request timeout.
- PDFs are read to text in the browser (pdfjs-dist, imported inside the handler); the server only receives text. Why: keeps uploads small and pdfjs out of the server bundle.
- Any URL fetched for a visitor must pass `checkPublicUrl` on every redirect hop. Why: the fetch endpoint is public.
- Recoverable failures return `{ ok: false, error }` with Spanish, user-facing copy; details are logged on the server only.
- The result PDF is built in the browser from the data (pdf-lib + embedded DejaVu fonts) as soon as a result arrives; the button only hands over the ready blob via `deliverFile`. Why: phones drop downloads started after an await, and standard PDF fonts lack the diagrams' arrows.

- Keep the user-supplied engine in `src/lib/engine-prompt.server.ts` verbatim except for explicitly approved edits; keep output adaptation separate. Why: engine updates must not change the JSON contract, PDF generation or interface.

- Keep the input draft and current reconstruction in a root-scoped React provider, with reading on /resultado and input on /. Why: navigation must preserve input without storing private content on a device or server.
