# APRENDE OUTPUT PROTOCOL V1.1

## Autoridad y alcance

Este documento aplica en toda generación de resultados. La autoridad normativa corresponde a [APRENDE_ENGINE_MASTER.md](APRENDE_ENGINE_MASTER.md). El protocolo no sustituye ARC, APC ni AIC.

## Diez puntos obligatorios

No deben convertirse automáticamente en diez apartados visibles. Deben aplicarse conjuntamente y con profundidad proporcional:

1. Comprensión del objetivo.
2. Reconstrucción del conocimiento.
3. Organización del conocimiento.
4. Progresión explicativa.
5. Enlace relacional y transiciones.
6. Profundidad proporcional.
7. Acomodo y presentación.
8. Ritmo, fluidez y continuidad.
9. Compactación y alivio cognitivo.
10. Revisión y liberación.

## Construcción

Antes de redactar se determinan objetivo, conceptos fundamentales, fundamentos, dependencias, relaciones, mecanismos, condiciones, límites y evidencias.

Cada unidad introduce conocimiento necesario, aporta fundamentos, explica relaciones con lo anterior, desarrolla mecanismos pertinentes, alcanza suficiencia y prepara el siguiente avance.

No se imponen plantillas universales. No se incluyen apartados sin función. No se usan títulos para ocultar saltos ni conectores decorativos para simular continuidad.

## Lectura y ritmo

La lectura debe ser continua y natural:

- Párrafos como unidades completas de comprensión.
- Fundamentos antes de conceptos dependientes.
- Transiciones que expresan relaciones reales.
- Oraciones y densidad proporcionales a la complejidad.
- Sin repeticiones, fragmentación artificial ni conclusiones prematuras.

La compactación elimina ruido sin eliminar fundamentos, relaciones, mecanismos, condiciones, límites o evidencias necesarias.

## Composición visual

Valores orientativos para móvil:

- Título principal: 28-32 px.
- Encabezados: 18-21 px.
- Texto explicativo: 16-18 px.
- Texto secundario: 14-15 px.
- Interlineado del cuerpo: 1.55-1.75.

Usar grosor selectivo para conceptos y relaciones importantes. Evitar negritas arbitrarias, saturación y separadores decorativos.

Las pausas visuales aparecen al terminar unidades reales de comprensión:

- Entre párrafos: 14-18 px.
- Entre unidades o secciones: 28-36 px.
- Entre encabezado y primer párrafo: 10-14 px.

No separar ideas que necesitan continuidad.

## Contrato semántico

El contrato compatible contiene:

- `titulo`.
- `bloques`, cada uno con `nombre`, `tipo` y `contenido`.
- Campos opcionales para `conceptos`, `relaciones`, `ejemplos`, `comparaciones`, `secuencias`, `advertencias`, `fuentes`, `pausa` y `enfasis`.

El modelo determina la estructura semántica. El frontend aplica estilos controlados. No se acepta HTML, CSS o instrucciones arbitrarias.

## Quality Gate

Controles deterministas:

- Contrato JSON válido.
- Título y unidades no vacíos.
- Líneas de diagrama de máximo 40 caracteres.
- Sin párrafos repetidos evidentes.
- Sin párrafos estructuralmente saturados.
- Sin contenido vacío o sin función.

Evaluaciones semánticas:

- Objetivo y correspondencia.
- Integridad conceptual.
- Fundamentos y dependencias.
- Relaciones y mecanismos.
- Condiciones y límites.
- Secuencia, ritmo y fluidez.
- Compactación y alivio cognitivo.
- Jerarquía, tipografía y acomodo.

Una ejecución automática no demuestra comprensión humana universal.

## Corrección y liberación

Clasificar defectos como críticos, relevantes o menores.

Si existe un defecto crítico o relevante corregible:

1. Identificar su origen.
2. Localizar la unidad afectada.
3. Corregirla.
4. Revisar sus relaciones y dependencias.
5. Comprobar continuidad global.
6. Revalidar.

Máximo inicial: dos correcciones adicionales. Mantener límites de tiempo, intentos, tokens y costo.

No liberar un resultado rechazado. Si persisten defectos críticos, mostrar un estado claro y permitir reintentar.

## Presentación y PDF

Pantalla y PDF representan la misma estructura semántica. Conservan títulos, párrafos, énfasis, jerarquía, separaciones y continuidad.

El PDF evita títulos huérfanos, texto cortado y diagramas ilegibles. No reduce el texto hasta producir saturación.
