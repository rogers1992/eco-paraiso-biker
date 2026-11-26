"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getCategories, type Category } from "@/lib/api";

interface CategoriesContextValue {
  categories: Category[];
  /** Índice por id para resolver el nombre de la categoría de un producto. */
  categoriesById: Map<number, Category>;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

const CategoriesContext = createContext<CategoriesContextValue | null>(null);

interface CategoriesProviderProps {
  children: ReactNode;
  /**
   * Categorías resueltas en el servidor. Si vienen informadas no se hace
   * ninguna petición desde el navegador.
   */
  initialCategories?: Category[];
}

/**
 * Las categorías se cargan una sola vez y se comparten entre el navbar, el
 * catálogo, las tarjetas de producto y el detalle.
 *
 * El endpoint público de productos no devuelve `category_name` (solo
 * `category_id`), por lo que el nombre debe resolverse en el cliente a partir
 * de este catálogo.
 */
export function CategoriesProvider({
  children,
  initialCategories,
}: CategoriesProviderProps) {
  const [categories, setCategories] = useState<Category[]>(initialCategories ?? []);
  const [isLoading, setIsLoading] = useState((initialCategories?.length ?? 0) === 0);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (initialCategories && initialCategories.length > 0) return;

    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getCategories();
        if (!cancelled) setCategories(data);
      } catch {
        if (!cancelled) {
          setError("No se pudieron cargar las categorías.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [attempt, initialCategories]);

  const categoriesById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );

  const value = useMemo<CategoriesContextValue>(
    () => ({
      categories,
      categoriesById,
      isLoading,
      error,
      retry: () => setAttempt((current) => current + 1),
    }),
    [categories, categoriesById, isLoading, error]
  );

  return (
    <CategoriesContext.Provider value={value}>{children}</CategoriesContext.Provider>
  );
}

export function useCategories(): CategoriesContextValue {
  const context = useContext(CategoriesContext);
  if (!context) {
    throw new Error("useCategories debe usarse dentro de CategoriesProvider");
  }
  return context;
}

/** Nombre de la categoría de un producto, si se conoce. */
export function useCategoryName(categoryId?: number | null): string | undefined {
  const { categoriesById } = useCategories();
  if (categoryId === undefined || categoryId === null) return undefined;
  return categoriesById.get(categoryId)?.name;
}
