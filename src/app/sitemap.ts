import type { MetadataRoute } from "next";
import { getAllProductsCached } from "@/lib/api-server";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/productos`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/categorias`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/nosotros`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/contacto`, changeFrequency: "monthly", priority: 0.6 },
  ];

  try {
    // El catálogo se descarga paginado: la API pública rechaza con HTTP 422
    // cualquier `limit` mayor a 100, por lo que un único pedido grande
    // devolvería un sitemap sin productos.
    const products = await getAllProductsCached();

    const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
      url: `${SITE_URL}/producto/${product.id}`,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

    return [...staticRoutes, ...productRoutes];
  } catch (error) {
    console.error("No se pudieron generar las URLs de productos del sitemap:", error);
    return staticRoutes;
  }
}
