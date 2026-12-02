import { cache } from "react";
import {
  backendGetCategories,
  backendGetProduct,
  backendGetProducts,
  MAX_PAGE_SIZE,
  type Category,
  type PaginatedProductsResponse,
  type Product,
} from "./backend";

/**
 * Envolturas memoizadas por petición.
 *
 * `generateMetadata` y el componente de página necesitan el mismo producto.
 * Sin `cache()` ambos realizarían una llamada duplicada a la API en cada visita.
 */
export const getProductCached = cache((productId: number) => backendGetProduct(productId));

export const getProductsCached = cache(
  (
    skip: number,
    limit: number,
    search?: string,
    categoryId?: number,
    sortBy?: string,
    order?: string
  ): Promise<PaginatedProductsResponse> =>
    backendGetProducts(skip, limit, search, categoryId, sortBy, order)
);

/** Total real de productos publicados, sin descargar el catálogo completo. */
export const getProductTotalCached = cache(async (): Promise<number> => {
  const { total } = await backendGetProducts(0, 1);
  return total;
});

export const getCategoriesCached = cache(async (): Promise<Category[]> => backendGetCategories());

/**
 * Catálogo completo, paginado, para contar productos por categoría.
 */
export const getAllProductsCached = cache(async (): Promise<Product[]> => {
  const first = await backendGetProducts(0, MAX_PAGE_SIZE);
  if (first.total_pages <= 1) return first.items;

  const remaining = await Promise.all(
    Array.from({ length: first.total_pages - 1 }, (_, index) =>
      backendGetProducts((index + 1) * MAX_PAGE_SIZE, MAX_PAGE_SIZE)
    )
  );

  return [...first.items, ...remaining.flatMap((response) => response.items)];
});
