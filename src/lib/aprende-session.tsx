import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import type { Reconstruction } from "@/lib/reconstruct.shared";
import { buildReconstructionPdf } from "@/lib/reconstruction-pdf";

export type Mode = "buscar" | "texto" | "enlace" | "pdf";
export type PdfState =
  | { status: "empty" }
  | { status: "reading"; name: string }
  | { status: "ready"; name: string; pages: number; text: string };
export type Outcome = { result: Reconstruction; truncated: boolean };
type PdfFile = { status: "preparing" } | { status: "ready"; blob: Blob } | { status: "failed" };

function useSessionState() {
  const [mode, setMode] = useState<Mode>("buscar");
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [pdf, setPdf] = useState<PdfState>({ status: "empty" });
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [pdfFile, setPdfFile] = useState<PdfFile>({ status: "preparing" });

  useEffect(() => {
    if (!outcome) return;
    let current = true;
    setPdfFile({ status: "preparing" });
    buildReconstructionPdf(outcome.result)
      .then((blob) => current && setPdfFile({ status: "ready", blob }))
      .catch((cause: unknown) => {
        console.error(cause);
        if (current) setPdfFile({ status: "failed" });
      });
    return () => {
      current = false;
    };
  }, [outcome]);

  return {
    mode,
    setMode,
    query,
    setQuery,
    text,
    setText,
    url,
    setUrl,
    pdf,
    setPdf,
    outcome,
    setOutcome,
    pdfFile,
  };
}

const SessionContext = createContext<ReturnType<typeof useSessionState> | null>(null);

export function AprendeSessionProvider({ children }: { children: ReactNode }) {
  const session = useSessionState();
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useAprendeSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("AprendeSessionProvider is required");
  return session;
}
