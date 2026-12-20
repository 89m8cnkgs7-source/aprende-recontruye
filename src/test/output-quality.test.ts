import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { evaluateExplanation } from "@/lib/semantic-gate";

import {
  QUALITY_LIMITS,
  buildCorrectionInstruction,
  validateReconstruction,
  validateSemanticAssessment,
  type ComprehensionPlan,
  type Reconstruction,
} from "@/lib/reconstruct.shared";

import { pdfFileName } from "@/lib/reconstruction-pdf";

const orbitalPlan: ComprehensionPlan = {
  objetivo: "Explicar cómo funciona una órbita",
  requisitos: [
    {
      id: "orbita",
      descripcion:
        "Explicar cómo la aceleración gravitatoria y la velocidad tangencial producen una trayectoria orbital.",
      tipo: "mecanismo",
      obligatorio: true,
    },
  ],
};

const superficial: Reconstruction = {
  titulo: "Cómo funciona una órbita",
  bloques: [
    {
      nombre: "Gravedad y órbitas",
      tipo: "texto",
      contenido:
        "La gravedad es una interacción fundamental. Newton la describió como una fuerza de atracción entre masas. La Tierra atrae a los satélites y permite que permanezcan en órbita.",
      relaciones: ["gravedad y órbitas"],
      secuencias: ["movimiento orbital"],
    },
  ],
};

const progresiva: Reconstruction = {
  titulo: "Cómo funciona una órbita",
  bloques: [
    {
      nombre: "Órbita",
      tipo: "texto",
      contenido:
        "La gravedad acelera al satélite hacia la Tierra. " +
        "Al mismo tiempo, el satélite tiene velocidad tangencial. " +
        "Por eso, mientras cae, avanza lateralmente. " +
        "Con una velocidad adecuada, su trayectoria curva " +
        "acompaña la curvatura terrestre y continúa en caída libre " +
        "sin alcanzar la superficie.",
      relaciones: ["gravedad y órbita"],
      secuencias: ["movimiento orbital"],
    },
  ],
};

describe("APRENDE mandatory output protocol", () => {
  it("accepts a structured reconstruction", () => {
    const gate = validateReconstruction({
      titulo: "La gravedad",
      bloques: [
        {
          nombre: "",
          tipo: "texto",
          contenido:
            "La gravedad explica por qué los cuerpos se atraen. Newton relacionó la caída con el movimiento orbital.",
          relaciones: ["caída y órbita"],
        },
      ],
    });

    expect(gate.passed).toBe(true);
    expect(gate.defects).toEqual([]);
  });

  it("rejects empty units", () => {
    const gate = validateReconstruction({
      titulo: "Ejemplo",
      bloques: [
        {
          nombre: "Vacío",
          tipo: "texto",
          contenido: " ",
        },
      ],
    });

    expect(
      gate.defects.map((defect) => defect.code),
    ).toContain("EMPTY_UNIT");
  });

  it("rejects repeated and structurally saturated paragraphs", () => {
    const repeated =
      "La energía se transforma sin desaparecer.";

    const gate = validateReconstruction({
      titulo: "Continuidad",
      bloques: [
        {
          nombre: "Primera",
          tipo: "texto",
          contenido: repeated,
        },
        {
          nombre: "Segunda",
          tipo: "texto",
          contenido: repeated,
        },
        {
          nombre: "Saturación",
          tipo: "texto",
          contenido: "Texto ".repeat(300),
        },
      ],
    });

    const codes = gate.defects.map(
      (defect) => defect.code,
    );

    expect(codes).toContain("REPEATED_PARAGRAPH");
    expect(codes).toContain("SATURATED_PARAGRAPH");
  });

  it("rejects diagrams with lines longer than the presentation limit", () => {
    const gate = validateReconstruction({
      titulo: "Diagrama",
      bloques: [
        {
          nombre: "Esquema",
          tipo: "diagrama",
          contenido:
            "Esta línea excede deliberadamente los cuarenta caracteres permitidos.",
        },
      ],
    });

    expect(
      gate.defects.map((defect) => defect.code),
    ).toContain("LONG_DIAGRAM_LINE");
  });

  it("limits additional corrections and request time", () => {
    expect(
      QUALITY_LIMITS.maxControlledCorrections,
    ).toBe(2);

    expect(
      QUALITY_LIMITS.openRouterTimeoutMs,
    ).toBeGreaterThan(0);
  });

  it("builds a localized correction instruction", () => {
    const instruction = buildCorrectionInstruction([
      {
        severity: "relevante",
        code: "REPEATED_PARAGRAPH",
        message: "Hay un párrafo repetido.",
      },
    ]);

    expect(instruction).toContain(
      "Corrige localmente",
    );

    expect(instruction).toContain(
      "REPEATED_PARAGRAPH",
    );
  });

  it("preserves the normative master and has a protocol document", () => {
    const root = resolve(process.cwd());

    const master = readFileSync(
      resolve(root, "APRENDE_ENGINE_MASTER.md"),
      "utf8",
    );

    const protocol = readFileSync(
      resolve(root, "APRENDE_OUTPUT_PROTOCOL.md"),
      "utf8",
    );

    expect(master).toContain(
      "APRENDE ENGINE 1.17",
    );

    expect(master).toContain(
      "1. IDENTIDAD Y PROPÓSITO",
    );

    expect(protocol).toContain(
      "Diez puntos obligatorios",
    );

    expect(protocol).toContain(
      "Quality Gate",
    );
  });

  it("generates a stable PDF filename", () => {
    expect(
      pdfFileName("¿Qué es la gravedad?"),
    ).toBe("aprende-que-es-la-gravedad.pdf");
  });

  it("rejects an encyclopedic explanation without a developed mechanism", async () => {
    const gate = await evaluateExplanation(
      orbitalPlan,
      superficial,
      async () => [
        {
          requirementId: "orbita",
          verdict: "incumplido",
          evidence:
            "La Tierra atrae a los satélites y permite que permanezcan en órbita.",
          explanation:
            "Se menciona el resultado, pero no se desarrolla la relación entre aceleración gravitatoria y velocidad tangencial.",
        },
      ],
    );

    expect(gate.passed).toBe(false);

    expect(
      gate.defects.some(
        (defect) =>
          defect.severity === "critica" ||
          defect.severity === "relevante",
      ),
    ).toBe(true);
  });

  it("detecta insuficiencia explicativa frente a una respuesta progresiva", async () => {
    const superficialGate =
      await evaluateExplanation(
        orbitalPlan,
        superficial,
        async () => [
          {
            requirementId: "orbita",
            verdict: "incumplido",
            evidence:
              "La Tierra atrae a los satélites y permite que permanezcan en órbita.",
            explanation:
              "No se explica cómo se produce la trayectoria orbital.",
          },
        ],
      );

    const progresivaGate =
      await evaluateExplanation(
        orbitalPlan,
        progresiva,
        async () => [
          {
            requirementId: "orbita",
            verdict: "cumplido",
            evidence:
              "La gravedad acelera al satélite hacia la Tierra.",
            explanation:
              "El desarrollo posterior conecta aceleración, velocidad tangencial y caída libre orbital.",
          },
        ],
      );

    expect(superficialGate.passed).toBe(false);
    expect(progresivaGate.passed).toBe(true);
  });

  it("valida requisitos semánticos obligatorios", () => {
    const aprobado = validateSemanticAssessment(
      orbitalPlan,
      [
        {
          requirementId: "orbita",
          fulfilled: true,
          evidence:
            "El satélite cae mientras avanza lateralmente.",
          explanation:
            "Se desarrolla el mecanismo orbital.",
        },
      ],
    );

    const rechazado = validateSemanticAssessment(
      orbitalPlan,
      [
        {
          requirementId: "orbita",
          fulfilled: false,
          evidence: "",
          explanation:
            "No se explica el mecanismo.",
        },
      ],
    );

    expect(aprobado.passed).toBe(true);
    expect(rechazado.passed).toBe(false);
  });

  it("no acepta una evaluación sin evidencia", () => {
    const gate = validateSemanticAssessment(
      orbitalPlan,
      [
        {
          requirementId: "orbita",
          fulfilled: true,
          evidence: "",
          explanation: "",
        },
      ],
    );

    expect(gate.passed).toBe(false);
  });

  it("rechaza evidencia ausente del contenido", () => {
    const result: Reconstruction = {
      titulo: "Órbita",
      bloques: [
        {
          nombre: "Explicación",
          tipo: "texto",
          contenido:
            "La gravedad atrae al satélite.",
        },
      ],
    };

    const gate = validateSemanticAssessment(
      orbitalPlan,
      [
        {
          requirementId: "orbita",
          fulfilled: true,
          evidence:
            "El satélite cae mientras avanza lateralmente.",
          explanation:
            "Se desarrolla el mecanismo orbital.",
        },
      ],
      result,
    );

    expect(gate.passed).toBe(false);
  });

  it("distingue evaluaciones semánticas aprobadas y rechazadas", () => {
    const insuficiente =
      validateSemanticAssessment(
        orbitalPlan,
        [
          {
            requirementId: "orbita",
            fulfilled: false,
            evidence:
              "La gravedad mantiene satélites en órbita.",
            explanation:
              "Menciona el resultado, pero no desarrolla el mecanismo.",
          },
        ],
      );

    const suficiente =
      validateSemanticAssessment(
        orbitalPlan,
        [
          {
            requirementId: "orbita",
            fulfilled: true,
            evidence:
              "La gravedad acelera el satélite hacia la Tierra mientras su velocidad tangencial lo desplaza lateralmente.",
            explanation:
              "Relaciona aceleración gravitatoria y movimiento tangencial.",
          },
        ],
      );

    expect(insuficiente.passed).toBe(false);
    expect(suficiente.passed).toBe(true);
  });

  it("no confunde evidencia presente con suficiencia semántica", async () => {
    const result: Reconstruction = {
      titulo: "Órbita",
      bloques: [
        {
          nombre: "Explicación",
          tipo: "texto",
          contenido:
            "La gravedad mantiene satélites en órbita.",
        },
      ],
    };

    const gate = await evaluateExplanation(
      orbitalPlan,
      result,
      async () => [
        {
          requirementId: "orbita",
          verdict: "incumplido",
          evidence:
            "La gravedad mantiene satélites en órbita.",
          explanation:
            "La evidencia aparece en el texto, pero no desarrolla el mecanismo.",
        },
      ],
    );

    expect(gate.passed).toBe(false);
  });

  it("rechaza una explicación insuficiente mediante el juez semántico", async () => {
    const result: Reconstruction = {
      titulo: "Órbitas",
      bloques: [
        {
          nombre: "Explicación",
          tipo: "texto",
          contenido:
            "La gravedad mantiene los satélites en órbita.",
        },
      ],
    };

    const gate = await evaluateExplanation(
      orbitalPlan,
      result,
      async () => [
        {
          requirementId: "orbita",
          verdict: "incumplido",
          evidence:
            "La gravedad mantiene los satélites en órbita.",
          explanation:
            "Describe el resultado, pero no desarrolla el mecanismo.",
        },
      ],
    );

    expect(gate.passed).toBe(false);
  });
});