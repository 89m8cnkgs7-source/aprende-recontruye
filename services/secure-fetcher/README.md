# Recuperador HTTPS local experimental

`retrievePage` valida URL y DNS, selecciona IPv4 pública, fija la resolución DNS en `https.request`, conserva SNI y verificación TLS, limita saltos, bytes y tiempo. **No se conecta todavía con APRENDE ni expone un servidor HTTP.**

Esta implementación requiere auditoría adicional: cobertura completa de rangos IP, DNS con timeout independiente, control de conexiones por socket, pruebas de integración TLS y DNS rebinding, validación del transporte inyectado, y política de despliegue. No habilitar entrada arbitraria de URLs en producción. IPv6 permanece bloqueado.

Pruebas locales: `node --test services/secure-fetcher/*.test.mjs`. No requieren OpenRouter.
