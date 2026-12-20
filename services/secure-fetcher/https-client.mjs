import https from "node:https";
import { isIP } from "node:net";
import { isBlockedIP } from "./server.mjs";
/**
 * Conecta a una IP previamente autorizada.
 * Conserva el dominio original para validar TLS.
 *
 * No utilizar directamente con entradas de usuarios
 * hasta completar la validación de red y DNS.
 */
export function createPinnedHttpsOptions(hostname, address) {
  if (!hostname || isIP(hostname)) {
    throw new Error("Dominio original inválido");
  }

  if (isIP(address) !== 4 || isBlockedIP(address)) {
  throw new Error("Dirección IP no pública o inválida");
}

  return {
    hostname,
    port: 443,
    servername: hostname,
    rejectUnauthorized: true,
    agent: false,
    lookup: (_hostname, _options, callback) => {
      callback(null, address, 4);
    },
  };
}

export function requestPinnedHttps(hostname, address) {
  const options = createPinnedHttpsOptions(hostname, address);

  return new Promise((resolve, reject) => {
    const request = https.request(
      {
        ...options,
        method: "GET",
        path: "/",
        timeout: 10000,
      },
      (response) => {
        response.resume();

        resolve({
          status: response.statusCode,
        });
      },
    );

    request.on("timeout", () => {
      request.destroy(new Error("Tiempo de espera agotado"));
    });

    request.on("error", reject);
    request.end();
  });
}