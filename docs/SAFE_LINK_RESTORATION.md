# Plan de recuperación segura de enlaces

Estado: pendiente de infraestructura y pruebas de integración. La lectura directa de enlaces sigue deshabilitada.

## Decisión técnica
No reactivar `fetchPageText` solo con validación de nombres, consultas DNS previas ni una lista de IP privadas. La comprobación debe aplicarse al destino efectivo de cada conexión para evitar DNS rebinding.

## Arquitectura propuesta
1. Recuperador aislado o gateway de salida que aplique políticas a la conexión real, sin acceso a redes privadas, loopback, link-local, reservadas ni metadatos cloud (IPv4/IPv6).
2. Resolver DNS y conectar a la misma IP verificada, o aplicar restricciones en la capa de red. Repetir para cada redirección.
3. Permitir solo HTTP/HTTPS en puertos aprobados; rechazar credenciales URL y destinos no públicos.
4. Límites de tiempo, bytes, redirecciones y solicitudes; no reenviar cookies ni credenciales.
5. Integración por binding seguro desde el Worker de APRENDE. No exponer el recuperador como proxy público abierto.

## Validación antes de habilitar
- Pruebas de integración de DNS público que resuelve a direcciones privadas IPv4/IPv6 y cambios de DNS entre comprobación y conexión.
- Redirecciones públicas y privadas encadenadas; timeout, tamaño, tipos MIME y bucles.
- Verificación en despliegue Cloudflare real con reglas de salida activas.
- Lint, pruebas y build aprobados. Comprobar que texto, búsqueda y PDF no sufren regresiones.

## Restricción
Hasta cumplir los criterios anteriores, mantener el bloqueo en `src/lib/reconstruct.functions.ts`. La PR #2 no debe fusionarse como si la lectura de enlaces estuviera restaurada.

Referencias oficiales:
- https://<scrubbed-url-domain>/workers/runtime-apis/fetch/
- https://<scrubbed-url-domain>/workers-vpc/
- https://<scrubbed-url-domain>/dynamic-workers/usage/egress-control/
