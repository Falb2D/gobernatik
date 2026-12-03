const rawApiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();

export const API_BASE_URL = rawApiUrl
  ? `${rawApiUrl.replace(/\/$/, "")}/api/`
  : "/api/";

/**
 * Arquitectura híbrida:
 * - Desarrollo local (`npm run dev`) o despliegue con `VITE_API_URL`: usa el backend Django.
 * - Despliegue estático en Vercel (`PROD` sin `VITE_API_URL`, o `VITE_STANDALONE=true`):
 *   activa automáticamente el Motor Standalone COBIT 2019 persistente en `localStorage`.
 */
export const IS_STANDALONE =
  import.meta.env.VITE_STANDALONE === "true" ||
  (Boolean(import.meta.env.PROD) && !rawApiUrl);
