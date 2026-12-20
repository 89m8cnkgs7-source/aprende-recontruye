# Entrega 1: criterios de cierre

Estado: NO CERTIFICADA. La lectura de enlaces en APRENDE permanece deshabilitada.

## Verificaciones pendientes
- Prueba TLS de integración con un servidor controlado y certificado no confiable: comprobar rechazo efectivo durante el handshake.
- Inspección del socket efectivo: confirmar que la conexión usa la IP autorizada y que el certificado se valida contra el hostname original.
- Auditoría de rangos IPv4 IANA especiales y revisión de excepciones. IPv6 permanece bloqueado.
- Pruebas de redirecciones y DNS rebinding con transporte real controlado.
- Revisión de tiempos límite de DNS, conexión y cuerpo, además de límites de memoria y cabeceras.

Las pruebas con transportes simulados no demuestran TLS ni egress reales. No integrar con solicitudes arbitrarias de usuarios ni fusionar como funcionalidad segura hasta completar las verificaciones.
