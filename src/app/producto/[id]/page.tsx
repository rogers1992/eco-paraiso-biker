import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailClient, {
  type RelatedProduct,
} from "@/components/product/ProductDetailClient";
import { type Product } from "@/lib/api";
import { getProductCached, getProductsCached } from "@/lib/api-server";
import { BRAND } from "@/lib/constants";
import { SITE_URL } from "@/lib/site";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Parseo estricto del identificador.
 * `Number.parseInt` aceptaba entradas inválidas como "12abc" o "12.9" y
 * terminaba mostrando un producto distinto al solicitado.
 */
export function parseProductId(value: string): number | null {
  if (!/^\d{1,12}$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const productId = parseProductId(id);

  if (productId === null) {
    return {
      title: "Producto no encontrado",
      robots: { index: false, follow: false },
    };
  }

  try {
    const product = await getProductCached(productId);
    const description =
      product.description?.slice(0, 160) ??
      `${product.name} en ${BRAND.name}. Accesorios para motociclistas con envío a todo el país.`;
    const image = product.image_url
      ? product.image_url.startsWith("http")
        ? product.image_url
        : undefined
      : undefined;

    return {
      title: `${product.name}`,
      description,
      alternates: { canonical: `/producto/${product.id}` },
      openGraph: {
        title: `${product.name} | ${BRAND.name}`,
        description,
        url: `${SITE_URL}/producto/${product.id}`,
        type: "website",
        images: image ? [{ url: image }] : undefined,
      },
    };
  } catch {
    return {
      title: "Producto",
      robots: { index: false, follow: false },
    };
  }
}

async function loadProductPage(productId: number): Promise<{
  product: Product | null;
  relatedProducts: RelatedProduct[];
}> {
  let product: Product | null = null;

  try {
    product = await getProductCached(productId);
  } catch {
    return { product: null, relatedProducts: [] };
  }

  if (!product.category_id) {
    return { product, relatedProducts: [] };
  }

  try {
    // Se piden 6 y se descartan hasta 4 para compensar el producto actual.
    const related = await getProductsCached(0, 6, undefined, product.category_id);
    const relatedProducts = related.items
      .filter((item) => item.id !== productId)
      .slice(0, 4);
    return { product, relatedProducts };
  } catch {
    // Los relacionados son un bloque opcional: si falla, el producto principal
    // sigue mostrándose con normalidad.
    return { product, relatedProducts: [] };
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const productId = parseProductId(id);

  if (productId === null) {
    notFound();
  }

  const { product, relatedProducts } = await loadProductPage(productId);

  if (!product) {
    notFound();
  }

  return (
    <ProductDetailClient
      product={product}
      relatedProducts={relatedProducts}
    />
  );
}
