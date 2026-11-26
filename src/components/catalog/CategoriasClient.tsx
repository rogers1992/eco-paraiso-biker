import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCategoryIcon } from "@/lib/categoryIcons";
import type { Category } from "@/lib/api";

interface CategoriasClientProps {
  categories: Category[];
  /** Número exacto de productos por categoría. */
  countsByCategory: Map<number, number>;
}

/**
 * Rejilla de categorías con el conteo real de productos.
 *
 * Se renderiza en el servidor: el HTML ya llega completo con los conteos,
 * sin depender de una petición posterior del navegador.
 */
export default function CategoriasClient({
  categories,
  countsByCategory,
}: CategoriasClientProps) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
      {categories.map((category) => {
        const IconComponent = getCategoryIcon(category.name);
        const productCount = countsByCategory.get(category.id) ?? 0;

        return (
          <Link
            key={category.id}
            href={`/productos?categoria=${category.id}`}
            className="group relative block aspect-[4/3] overflow-hidden rounded-xl bg-gradient-to-br from-brand to-action transition-all duration-300 hover:from-action hover:to-brand md:aspect-square"
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <IconComponent
                aria-hidden="true"
                className="size-16 text-white/25 transition-transform duration-300 group-hover:scale-110 md:size-24"
              />
            </div>
            <div className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-white/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <ArrowRight aria-hidden="true" className="size-5 text-white" />
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 md:p-6">
              <h2 className="mb-1 line-clamp-2 text-lg text-white md:text-2xl">
                {category.name}
              </h2>
              <p className="font-sans text-sm text-white/80">
                {productCount} {productCount === 1 ? "producto" : "productos"}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
