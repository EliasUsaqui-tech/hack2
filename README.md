# TropelCare Control Room

Consola operativa frontend para la hackathon TropelCare - Pizza Protocol.

## Integrantes

- Elias Alonso Usaqui Cabezas
- Luciano Sanchez Goicochea

## Stack

- React 18 + TypeScript estricto
- Vite
- React Router v6
- Tailwind CSS v4
- Axios

## Instalación

```bash
npm install
cp .env.example .env
# editar .env y poner la URL del backend
npm run dev
```

## Variables requeridas

```
VITE_API_BASE_URL=https://<backend-url>/api/v1
```

## Comandos

- `npm run dev` - desarrollo
- `npm run typecheck` - validación TS
- `npm run build` - build producción

## Deploy

Hecho en Vercel/Netlify. Configurar la variable `VITE_API_BASE_URL` y agregar
rewrite a `index.html` para SPA.

**vercel.json (si usas Vercel):**

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

**netlify.toml (si usas Netlify):**

```toml
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

## Decisiones técnicas

- **Sin React Query / SWR**: gestión manual con `useEffect` + `AbortController`.
- **Race conditions**: contador de secuencia (`requestSeq`) + `AbortController` por request. Las respuestas que llegan después de un cambio de filtros se descartan.
- **URL como fuente de verdad**: `useSearchParams` para filtros, paginación y orden. Recargar o compartir la URL restaura el estado exacto.
- **Infinite scroll real**: `IntersectionObserver` con sentinel. Cursor opaco del backend. Una sola request en vuelo (`inFlightRef`). Dedup por `Set<string>` de IDs.
- **Posición preservada al ver detalle**: cache módulo-level del feed (items, cursor, scrollY) que se restaura al volver.
- **Recuperación de error**: si una página posterior falla, los items previos se conservan y se ofrece reintentar.
- **PATCH**: deshabilita botones durante la request, confirmación al éxito, error accionable, restaura estado previo en fallo.
- **Scrollytelling**: visual sticky, narrativa scrolleable, IntersectionObserver para etapa activa, CSS `animation-timeline: view()` con fallback IntersectionObserver, View Transition API con fallback `cb()`, navegación con flechas/PageUp/PageDown/Home/End, `prefers-reduced-motion` respetado.
