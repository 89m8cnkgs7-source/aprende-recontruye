# Aprende Recontruye

Cra una app visualmente igual cada botón funcionando

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://aprende-recontruye.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/61a1d847-47a3-41dd-aba1-0e108eec6e7e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## OpenRouter

La generación requiere una clave de API de OpenRouter.

1. Crea una clave en https://openrouter.ai/keys.
2. Localmente, copia `.env.example` a `.env` y reemplaza `sk-or-v1-tu-clave` por tu clave.
3. En Lovable o en el proveedor de despliegue, añade `OPENROUTER_API_KEY` como secreto.
4. Reinicia el servidor o vuelve a desplegar después de guardar el secreto.

Variables opcionales:

- `OPENROUTER_MODELS`: modelos separados por comas en orden de respaldo.
  Ejemplo: `modelo-a,modelo-b`. Si falta, se usa
  `nvidia/nemotron-3.5-super-vl:free`.
- `ARC_ENABLED`: está desactivado por defecto. Usa `ARC_ENABLED=true` para
  activar el plan ARC inicial; con `false` o sin definirla, la reconstrucción
  va directo a una sola llamada de generación.
- `KIDS_IMAGE_MODEL`: modelo de imágenes de OpenRouter. Si falta, el bloque de
  ilustración se oculta y no se realiza la llamada de generación.
