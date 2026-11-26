import type { Metadata } from "next";
import CategoriasClient from "@/components/catalog/CategoriasClient";
import { getCategoriesCached, getAllProductsCached } from "@/lib/api-server";
import { BRAND } from "@/lib/constants";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Categorías",
  description: `Explora las categorías de accesorios para motociclistas disponibles en ${BRAND.name}: cascos, protecciones, guantes y más.`,
  alternates: { canonical: "/categorias" },
  openGraph: {
    title: `Categorías | ${BRAND.name}`,
    description:
      "Explora las categorías de accesorios para motociclistas: cascos, protecciones, guantes y más.",
    url: "/categorias",
    type: "website",
  },
};

export default async function CategoriasPage() {
  const [categories, products] = await Promise.all([
    getCategoriesCached().catch(() => []),
    getAllProductsCached().catch(() => []),
  ]);

  if (categories.length === 0) {
    return (
      <div className="min-h-screen bg-surface-subtle">
        <div className="container mx-auto px-4 py-8">
          <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <h1 className="mb-2 text-3xl text-foreground">Categorías no disponibles</h1>
            <p role="alert" className="mb-6 text-content-muted">
              No pudimos cargar las categorías en este momento. Recarga la página o
              escríbenos por WhatsApp.
            </p>
            <a
              href="/contacto"
              className="inline-flex h-11 items-center justify-center rounded-full bg-action px-6 text-sm font-bold text-white transition-colors hover:bg-action-hover"
            >
              Contáctanos
            </a>
          </div>
        </div>
      </div>
    );
  }

  const countsByCategory = new Map<number, number>();
  for (const product of products) {
    countsByCategory.set(
      product.category_id,
      (countsByCategory.get(product.category_id) ?? 0) + 1
    );
  }

  return (
    <div className="min-h-screen bg-surface-subtle">
      <div className="container mx-auto px-4 py-8 md:py-10">
        <div className="mb-8">
          <h1 className="mb-2 text-4xl text-foreground md:text-5xl">Categorías</h1>
          <p className="font-sans text-content-muted">
            Explora nuestras categorías de productos
          </p>
        </div>

        <CategoriasClient
          categories={categories}
          countsByCategory={countsByCategory}
        />
      </div>
    </div>
  );
}
