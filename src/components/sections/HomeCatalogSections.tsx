import { CategoriesGrid } from "./CategoriesGrid";
import { FeaturedProducts } from "./FeaturedProducts";
import { Reveal } from "@/components/ui/Reveal";
import { getCategoriesCached, getProductsCached } from "@/lib/api-server";

/**
 * Secciones de catálogo del inicio.
 *
 * Se resuelven en el servidor para que las tarjetas de producto y las
 * categorías lleguen en el HTML inicial (mejor SEO y primer render más rápido).
 */
export async function HomeCatalogSections() {
  const [productsData, categories] = await Promise.all([
    getProductsCached(0, 8).catch(() => null),
    getCategoriesCached().catch(() => []),
  ]);

  const products = productsData?.items ?? [];

  if (products.length === 0 && categories.length === 0) {
    return null;
  }

  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));

  return (
    <>
      <Reveal>
        <CategoriesGrid categories={categories} />
      </Reveal>
      <Reveal delay={0.08}>
        <FeaturedProducts products={products} categoryNames={categoryNames} />
      </Reveal>
    </>
  );
}
