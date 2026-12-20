# Seguridad de recuperación de enlaces (APRENDE)

## Estado
La función `fetchPageText` comprueba el formato de la URL y vuelve a comprobar cada redirección antes de realizar la siguiente solicitud. Hay pruebas unitarias para destinos IP literales reservados y redirecciones. **Esto no equivale a protección SSRF completa.**

## Riesgo pendiente
Un dominio aparentemente público puede resolver a una dirección IP privada o reservada. Validar solo el nombre y consultar DNS por separado no es suficiente: la dirección puede cambiar entre la comprobación y la conexión (DNS rebinding / TOCTOU). En el runtime Cloudflare Workers tampoco debe suponerse que existe el módulo `node:dns` ni que puede fijarse el socket a una IP comprobada.

## Condición para habilitar URLs arbitrarias en producción
Se requiere un control de salida de red que aplique la política al destino efectivo de **cada conexión**, incluyendo todas las redirecciones, IPv4 e IPv6. Preferir un proxy de recuperación aislado con bloqueo de redes internas, link-local, loopback, multicast, rangos reservados y metadatos de nube, además de límites de tiempo, tamaño y número de saltos. El proxy debe fijar la IP comprobada al realizar la conexión, o imponer la política directamente en la capa de red. No confiar solo en validaciones de cadenas ni en DNS-over-HTTPS previo a `fetch`.

## Verificación requerida
- Dominios que resuelven a 127.0.0.1, 10.0.0.1, 169.254.169.254, ::1 y fc00::/7.
- Cambio de respuesta DNS entre validación y conexión.
- Redirección de dominio público a destino interno y redirecciones encadenadas.
- URLs públicas válidas, PDF y respuestas demasiado grandes.
- Tiempo de espera, límite de redirecciones y errores de red.

## Restricción operativa
No considerar aprobada la publicación pública con entrada de URLs arbitrarias hasta validar el control de salida en el entorno real. Los tests unitarios con `fetch` simulado no verifican el destino real de la conexión.

No se altera APRENDE ENGINE 1.17, ARC, APC, AIC ni OpenRouter.
