// Server-only module: direct backend calls and route handler helpers

export const BACKEND_URL =
  process.env.BACKEND_API_URL || "https://fastapi-backend-pb.onrender.com/api";

/**
 * Límite máximo de `limit` aceptado por la API pública (ver schema OpenAPI).
 * Superarlo devuelve HTTP 422 y rompe por completo la respuesta paginada.
 */
export const MAX_PAGE_SIZE = 100;

const FETCH_TIMEOUT = 15000;

/**
 * Minimal fetch wrapper for server-side backend calls.
 * No retries (SSR should fail fast), just timeout + error mapping.
 */
export async function backendFetch<T>(
  path: string,
  options: RequestInit = {},
  parse: (raw: unknown) => T = (raw) => raw as T
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

  try {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        accept: "application/json",
        ...options.headers,
      },
    });

    if (!res.ok) {
      throw new Error(`Backend error: ${res.status} ${res.statusText}`);
    }

    const body = await res.json();
    return parse(body);
  } finally {
    clearTimeout(timeoutId);
  }
}

// Normalization helpers (copied from api.ts to keep backend.ts self-contained)

function toNumber(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  barcode?: string;
  description?: string;
  unit_price: number;
  weight?: number;
  image_url?: string;
  category_id: number;
  category_name?: string | null;
  supplier_id?: number;
  is_active: boolean;
  stock?: number;
  in_stock?: boolean;
  created_at: string;
  updated_at?: string;
  current_cost?: number | null;
  images?: ProductImage[];
}

export interface ProductImage {
  id: number;
  product_id: number;
  image_url: string;
  is_primary: boolean;
  sort_order: number;
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  parent_id?: number | null;
  created_at: string;
}

export interface PaginatedProductsResponse {
  items: Product[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ContactFormData {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
}

export interface ContactFormResponse {
  id: number;
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

function normalizeProduct(raw: Product): Product {
  return {
    ...raw,
    unit_price: toNumber(raw.unit_price),
    stock: typeof raw.stock === "number" ? raw.stock : undefined,
    in_stock: typeof raw.in_stock === "boolean" ? raw.in_stock : undefined,
  };
}

function normalizeProducts(raw: unknown): PaginatedProductsResponse {
  const payload = (raw ?? {}) as Partial<PaginatedProductsResponse>;
  const items = Array.isArray(payload.items) ? payload.items.map(normalizeProduct) : [];
  const total = toNumber(payload.total);
  const pageSize = toNumber(payload.page_size) || items.length || 100;
  const totalPages = toNumber(payload.total_pages) || (total > 0 ? Math.ceil(total / pageSize) : 1);

  return {
    items,
    total,
    page: toNumber(payload.page) || 1,
    page_size: pageSize,
    total_pages: Math.max(1, totalPages),
  };
}

// Direct backend call functions for server-side use (SSR, route handlers)

export async function backendGetProducts(
  skip = 0,
  limit = 20,
  search?: string,
  categoryId?: number,
  sortBy?: string,
  order?: string
): Promise<PaginatedProductsResponse> {
  const params = new URLSearchParams({
    skip: String(Math.max(0, Math.floor(skip))),
    limit: String(Math.min(Math.max(1, Math.floor(limit)), 100)),
  });
  if (search) params.set("search", search);
  if (categoryId !== undefined) params.set("category_id", String(categoryId));
  if (sortBy) params.set("sort_by", sortBy);
  if (order) params.set("order", order);

  return backendFetch<PaginatedProductsResponse>(
    `/public/products?${params}`,
    {},
    normalizeProducts
  );
}

export async function backendGetProduct(id: number): Promise<Product> {
  return backendFetch<Product>(`/public/products/${id}`, {}, (raw) => normalizeProduct(raw as Product));
}

export async function backendGetCategories(): Promise<Category[]> {
  return backendFetch<Category[]>("/public/categories", {}, (payload) =>
    Array.isArray(payload) ? (payload as Category[]) : []
  );
}

export async function backendSubmitContactForm(
  data: ContactFormData
): Promise<ContactFormResponse> {
  return backendFetch<ContactFormResponse>(
    "/public/contact",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
    (payload) => payload as ContactFormResponse
  );
}
