export const LINK_FETCH_ENABLED = false as boolean;

/** Do not enable without connection-level egress controls and integration tests. */
export function linkFetchUnavailable(): { ok: false; error: string } {
  return {
    ok: false,
    error:
      "La lectura directa de enlaces está temporalmente deshabilitada por seguridad. Copia el texto de la página y utiliza la opción Texto.",
  };
}
