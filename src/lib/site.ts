/**
 * URL base del sitio.
 *
 * Se resuelve desde `NEXT_PUBLIC_SITE_URL` para que el mismo build funcione
 * en un dominio propio y en el dominio de despliegue (Render), sin tener que
 * editar canonicales, sitemap ni datos estructurados a mano.
 */
const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://paraisobiker.com";

export const SITE_URL = rawSiteUrl.replace(/\/+$/, "");
