import { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routeTree } from "@/routeTree.gen";
const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@tanstack/react-start", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useServerFn: () => request,
}));
vi.mock("@/lib/reconstruction-pdf", () => ({
  buildReconstructionPdf: () => Promise.resolve(new Blob(["pdf"])),
  pdfFileName: () => "resultado.pdf",
}));
beforeEach(() => {
  window.sessionStorage.removeItem("aprende-kids-home-examples-v1");
});
afterEach(() => {
  cleanup();
  request.mockReset();
  window.sessionStorage.removeItem("aprende-kids-home-examples-v1");
});
const answer = {
  ok: true,
  truncated: false,
  result: {
    titulo: "La lluvia",
    bloques: [
      {
        nombre: "El agua",
        tipo: "texto",
        contenido: "El vapor se enfría.",
        conceptos: ["el vapor de agua"],
      },
    ],
  },
};
async function start() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/"] }),
    context: { queryClient: client },
  });
  await router.load();
  render(
    <QueryClientProvider client={client}>
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>
    </QueryClientProvider>,
  );
  await screen.findByRole("button", { name: "¿Por qué llueve?" });
}
describe("Automatic exploration", () => {
  it("starts a search on example click, preserves the input and changes examples on return", async () => {
    request.mockResolvedValue(answer);
    await start();
    fireEvent.click(screen.getByRole("button", { name: "¿Por qué llueve?" }));
    await screen.findByRole("article", { name: "Reconstrucción" });
    expect(request.mock.calls[0]?.[0]).toEqual({
      data: { kind: "search", query: "¿Por qué llueve?" },
    });
    fireEvent.click(screen.getByRole("link", { name: "ATRÁS" }));
    await screen.findByRole("button", { name: "¿Cómo se forma el arcoíris?" });
    expect(screen.getByLabelText("Pregunta o tema")).toHaveValue("¿Por qué llueve?");
  });
  it("the avatar suggestion automatically sends the related topic to the same search", async () => {
    request.mockResolvedValue(answer);
    await start();
    fireEvent.click(screen.getByRole("button", { name: "¿Por qué llueve?" }));
    await screen.findByRole("article", { name: "Reconstrucción" });
    fireEvent.click(
      screen.getByRole("button", {
        name: "¿Seguimos explorando? ¿Cómo funciona el vapor de agua?",
      }),
    );
    await waitFor(() =>
      expect(request.mock.calls[1]?.[0]).toEqual({
        data: { kind: "search", query: "¿Cómo funciona el vapor de agua?" },
      }),
    );
    expect(request).toHaveBeenCalledTimes(2);
  });
});
