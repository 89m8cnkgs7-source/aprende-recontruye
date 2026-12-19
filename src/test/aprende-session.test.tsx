import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AprendeSessionProvider, useAprendeSession } from "@/lib/aprende-session";

vi.mock("@/lib/reconstruction-pdf", () => ({ buildReconstructionPdf: vi.fn() }));
afterEach(cleanup);

function Entrada() {
  const session = useAprendeSession();
  return (
    <>
      <input
        aria-label="Tema"
        value={session.query}
        onChange={(e) => session.setQuery(e.target.value)}
      />
      <input
        aria-label="Texto"
        value={session.text}
        onChange={(e) => session.setText(e.target.value)}
      />
      <input
        aria-label="Enlace"
        value={session.url}
        onChange={(e) => session.setUrl(e.target.value)}
      />
      <button
        onClick={() =>
          session.setPdf({
            status: "ready",
            name: "entrada.pdf",
            pages: 1,
            text: "Contenido del PDF",
          })
        }
      >
        Elegir PDF
      </button>
      <p>{session.pdf.status === "ready" ? session.pdf.name : "Sin PDF"}</p>
    </>
  );
}
function Harness() {
  const [reading, setReading] = useState(false);
  return (
    <AprendeSessionProvider>
      <button onClick={() => setReading(!reading)}>{reading ? "ATRÁS" : "Abrir lectura"}</button>
      {reading ? <p>Lectura</p> : <Entrada />}
    </AprendeSessionProvider>
  );
}

describe("Input preserved when returning from reading", () => {
  it("keeps the search topic", () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText("Tema"), {
      target: { value: "Cómo funciona la fotosíntesis" },
    });
    fireEvent.click(screen.getByText("Abrir lectura"));
    fireEvent.click(screen.getByText("ATRÁS"));
    expect(screen.getByLabelText("Tema")).toHaveValue("Cómo funciona la fotosíntesis");
  });
  it("keeps pasted text", () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText("Texto"), { target: { value: "Mi texto original" } });
    fireEvent.click(screen.getByText("Abrir lectura"));
    expect(screen.queryByLabelText("Texto")).toBeNull();
    fireEvent.click(screen.getByText("ATRÁS"));
    expect(screen.getByLabelText("Texto")).toHaveValue("Mi texto original");
  });
  it("keeps the link", () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText("Enlace"), {
      target: { value: "https://example.com/tema" },
    });
    fireEvent.click(screen.getByText("Abrir lectura"));
    fireEvent.click(screen.getByText("ATRÁS"));
    expect(screen.getByLabelText("Enlace")).toHaveValue("https://example.com/tema");
  });
  it("keeps the selected PDF", () => {
    render(<Harness />);
    fireEvent.click(screen.getByText("Elegir PDF"));
    fireEvent.click(screen.getByText("Abrir lectura"));
    fireEvent.click(screen.getByText("ATRÁS"));
    expect(screen.getByText("entrada.pdf")).toBeInTheDocument();
  });
});
