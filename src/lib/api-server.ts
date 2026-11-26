import { cache } from "react";
import {
  getAllProducts,
  getCategories,
  getProduct,
  getProducts,
  type Category,
  type PaginatedProductsResponse,
} from "./api";

/**
 * Envolturas memoizadas por petición.
 *
 * `generateMetadata` y el componente de página necesitan el mismo producto.
 * Sin `cache()` ambos realizarían una llamada duplicada a la API en cada visita.
 */
export const getProductCached = cache((productId: number) => getProduct(productId));

export const getProductsCached = cache(
  (
    skip: number,
    limit: number,
    search?: string,
    categoryId?: number,
    sortBy?: string,
    order?: string
  ): Promise<PaginatedProductsResponse> =>
    getProducts(skip, limit, search, categoryId, sortBy, order)
);

/** Total real de productos publicados, sin descargar el catálogo completo. */
export const getProductTotalCached = cache(async (): Promise<number> => {
  const { total } = await getProducts(0, 1);
  return total;
});

export const getCategoriesCached = cache(async (): Promise<Category[]> => getCategories());

/** Catálogo completo, paginado, para contar productos por categoría. */
export const getAllProductsCached = cache(async () => getAllProducts());
