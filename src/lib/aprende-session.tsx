import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import type { Reconstruction } from "@/lib/reconstruct.shared";
import { buildReconstructionPdf } from "@/lib/reconstruction-pdf";

export type Mode = "buscar" | "texto";

export type Outcome = {
  result: Reconstruction;
  truncated: boolean;
};

type PdfFile = { status: "preparing" } | { status: "ready"; blob: Blob } | { status: "failed" };
type PdfContext = {
  displayQuestion: string;
  opening: string;
  generatedImage: string | null;
};

function useSessionState() {
  const [mode, setMode] = useState<Mode>("buscar");
  const [pendingSearch, setPendingSearch] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [pdfFile, setPdfFile] = useState<PdfFile>({
    status: "preparing",
  });
  const [pdfContext, setPdfContext] = useState<PdfContext | null>(null);

  useEffect(() => {
    if (!outcome) return;

    let current = true;
    setPdfFile({ status: "preparing" });

    buildReconstructionPdf(outcome.result, pdfContext ?? undefined)
      .then((blob) => {
        if (current) setPdfFile({ status: "ready", blob });
      })
      .catch((cause: unknown) => {
        console.error(cause);
        if (current) setPdfFile({ status: "failed" });
      });

    return () => {
      current = false;
    };
  }, [outcome, pdfContext]);

  return {
    pendingSearch,
    setPendingSearch,
    mode,
    setMode,
    query,
    setQuery,
    text,
    setText,
    outcome,
    setOutcome,
    pdfFile,
    pdfContext,
    setPdfContext,
  };
}

const SessionContext = createContext<ReturnType<typeof useSessionState> | null>(null);

export function AprendeSessionProvider({ children }: { children: ReactNode }) {
  const session = useSessionState();

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useAprendeSession() {
  const session = useContext(SessionContext);

  if (!session) {
    throw new Error("AprendeSessionProvider is required");
  }

  return session;
}
