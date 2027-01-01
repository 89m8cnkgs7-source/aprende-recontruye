# CPC + GCPI: diseño aislado de APRENDE Kids

Estado: especificación experimental, no integrada aún en la ruta de generación.

CPC define la experiencia de comprensión progresiva. GCPI construye desde el origen conocimiento, relaciones, vocabulario y ritmo. Sus siete fundamentos actúan conjuntamente, sin convertirse en una plantilla visible.

## Límites
- El motor anterior y sus protocolos permanecen intactos.
- Kids deberá tener un solo contrato de entrada/salida y un Quality Gate propio.
- OpenRouter puede reutilizarse como transporte, no como fuente de instrucciones heredadas.
- La interfaz, ilustraciones, PDF, navegación y estilos deben permanecer intactos.
- No se habilita el nuevo motor hasta validar contratos, pruebas, compilación y recorrido visual.

## Próximos pasos
1. Identificar consumidores de reconstruct.functions.ts y reconstruct.shared.ts.
2. Crear una ruta de servidor Kids separada con esquema de salida validado y puerta de calidad propia.
3. Conectar la ruta sin alterar los componentes visuales.
4. Probar con transporte simulado y casos educativos; después verificar TypeScript, Vitest, build, PDF y vista móvil.
5. Activar solo en la rama experimental; no fusionar ni desplegar automáticamente.
