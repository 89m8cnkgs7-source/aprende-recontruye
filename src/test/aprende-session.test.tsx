import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  AprendeSessionProvider,
  useAprendeSession,
} from "@/lib/aprende-session";

vi.mock("@/lib/reconstruction-pdf", () => ({
  buildReconstructionPdf: vi.fn(),
}));

afterEach(cleanup);

function Entrada() {
  const session = useAprendeSession();

  return (
    <>
      <button onClick={() => session.setMode("buscar")}>Buscar</button>
      <button onClick={() => session.setMode("texto")}>Texto</button>
      <p data-testid="modo">{session.mode}</p>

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
    </>
  );
}

function Harness() {
  const [reading, setReading] = useState(false);

  return (
    <AprendeSessionProvider>
      <button onClick={() => setReading(!reading)}>
        {reading ? "ATRÁS" : "Abrir lectura"}
      </button>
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
    expect(screen.getByLabelText("Tema")).toHaveValue(
      "Cómo funciona la fotosíntesis",
    );
  });

  it("keeps pasted text", () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText("Texto"), {
      target: { value: "Mi texto original" },
    });
    fireEvent.click(screen.getByText("Abrir lectura"));
    fireEvent.click(screen.getByText("ATRÁS"));
    expect(screen.getByLabelText("Texto")).toHaveValue(
      "Mi texto original",
    );
  });

  it("starts in search mode", () => {
    render(<Harness />);
    expect(screen.getByTestId("modo")).toHaveTextContent("buscar");
  });

  it("switches between search and text modes", () => {
    render(<Harness />);
    fireEvent.click(screen.getByText("Texto"));
    expect(screen.getByTestId("modo")).toHaveTextContent("texto");
    fireEvent.click(screen.getByText("Buscar"));
    expect(screen.getByTestId("modo")).toHaveTextContent("buscar");
  });
});
