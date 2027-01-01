import type { Reconstruction } from "@/lib/reconstruct.shared";

export const kidsResultFixture: Reconstruction = {
  titulo: "¿Por qué llueve?",
  bloques: [
    {
      nombre: "La llegada del vapor",
      tipo: "texto",
      contenido:
        "El Sol calienta el agua de los océanos, los lagos y los ríos. Ese calor convierte parte del agua en vapor, que sube hacia el cielo.",
      pausa: "parrafo",
      enfasis: [
        { texto: "El Sol", peso: "bold" },
        { texto: "convierte parte del agua en vapor", peso: "semibold" },
      ],
    },
    {
      nombre: "Cómo se forman las nubes",
      tipo: "texto",
      contenido:
        "Cuando el vapor asciende, el aire se vuelve más frío. El vapor se enfría y cambia a gotitas diminutas. Muchas gotitas juntas forman una nube.",
      pausa: "unidad",
      enfasis: [
        { texto: "aire se vuelve más frío", peso: "medium" },
        { texto: "gotitas diminutas", peso: "bold" },
      ],
    },
    {
      nombre: "Por qué cae la lluvia",
      tipo: "texto",
      contenido:
        "Dentro de la nube, las gotitas se juntan. Cuando una gota crece demasiado, el aire ya no puede sostenerla y cae como lluvia.",
      pausa: "seccion",
      enfasis: [
        { texto: "se juntan", peso: "semibold" },
        { texto: "cae como lluvia", peso: "bold" },
      ],
    },
    {
      nombre: "Una idea para recordar",
      tipo: "texto",
      contenido:
        "La lluvia es parte de un ciclo: el agua sube como vapor, forma nubes y vuelve a caer. Este ciclo continúa porque el Sol aporta energía.",
      pausa: "parrafo",
      enfasis: [
        { texto: "agua sube como vapor", peso: "medium" },
        { texto: "Sol aporta energía", peso: "semibold" },
      ],
    },
  ],
};
