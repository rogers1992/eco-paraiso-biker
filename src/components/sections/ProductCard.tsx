"use client";

import Link from "next/link";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useCategoryName } from "@/context/CategoriesContext";
import { Bike, ShoppingBag } from "lucide-react";
import { Product, getImageUrl, getStockInfo } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/context/CartContext";

interface ProductCardProps {
  product: Product;
  /** Nombre de la categoría. Si se omite, se resuelve desde el catálogo. */
  categoryName?: string;
}

const IMAGE_SIZES =
  "(min-width: 1536px) 280px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, (min-width: 360px) 48vw, 100vw";

export function ProductCard({ product, categoryName }: ProductCardProps) {
  const imageUrl = getImageUrl(product.image_url || "");
  const { addItem, openCart } = useCart();
  const { toast } = useToast();
  const contextCategoryName = useCategoryName(product.category_id);

  const stock = getStockInfo(product);
  const soldOut = stock.known && !stock.inStock;
  const resolvedCategoryName =
    categoryName ?? product.category_name ?? contextCategoryName;

  function handleAdd() {
    if (soldOut) return;

    const outcome = addItem(product);

    if (!outcome.added) {
      toast(
        outcome.reason === "max_stock"
          ? "No hay más unidades disponibles de este producto."
          : "Llegaste al máximo de unidades por producto.",
        { tone: "error" }
      );
      return;
    }

    toast(`${product.name} se agregó al carrito.`, {
      tone: "success",
      action: {
        label: "Ver carrito",
        onClick: openCart,
      },
    });
  }

  return (
    <Card className="group h-full min-w-0 overflow-hidden transition-shadow duration-200 hover:shadow-lg">
      <Link
        href={`/producto/${product.id}`}
        className="relative block aspect-square overflow-hidden bg-surface-subtle"
      >
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            sizes={IMAGE_SIZES}
            className="object-contain p-3 transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-content-muted">
            <Bike aria-hidden="true" className="size-14 text-brand/40" />
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {resolvedCategoryName && (
          <p className="mb-1 truncate text-xs text-content-muted">
            {resolvedCategoryName}
          </p>
        )}

        <h3 className="mb-2 line-clamp-2 min-h-[2.5rem] font-sans text-sm font-semibold leading-snug text-foreground">
          <Link href={`/producto/${product.id}`}>{product.name}</Link>
        </h3>

        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="font-sans text-lg font-bold text-action">
            {formatCurrency(product.unit_price)}
          </p>
          {stock.known && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${
                soldOut
                  ? "bg-surface-muted text-content-muted"
                  : "bg-success-100 text-success-700"
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${
                  soldOut ? "bg-content-muted" : "bg-success-700"
                }`}
              />
              {soldOut ? "Sin stock" : "En stock"}
            </span>
          )}
        </div>

        <Button
          onClick={handleAdd}
          disabled={soldOut}
          className="mt-auto w-full"
        >
          <ShoppingBag aria-hidden="true" className="size-4" />
          {soldOut ? "Sin stock" : "Agregar"}
        </Button>
      </div>
    </Card>
  );
}
