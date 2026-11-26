import { API_URL, IMAGE_BASE_URL } from "./constants";

export { API_URL, IMAGE_BASE_URL };

/**
 * Límite máximo de `limit` aceptado por la API pública (ver schema OpenAPI).
 * Superarlo devuelve HTTP 422 y rompe por completo la respuesta paginada.
 */
export const MAX_PAGE_SIZE = 100;

const FETCH_TIMEOUT = 15000;

/**
 * Reintentos ante fallos transitorios (timeout o red).
 *
 * El backend en Render se suspende cuando no recibe tráfico: la primera
 * petición tras un periodo de inactividad tarda en despertar y agota el
 * tiempo de espera. Reintentar con espera creciente evita mostrar un error
 * al usuario en ese escenario tan habitual.
 */
const RETRY_DELAYS_MS = [1200, 3000];

export function getImageUrl(filename: string): string {
  if (!filename) return "";
  if (filename.startsWith("http")) return filename;
  return `${IMAGE_BASE_URL}${filename}`;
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

/* -------------------------------------------------------------------------- */
/* Errores                                                                     */
/* -------------------------------------------------------------------------- */

export type ApiErrorKind = "network" | "timeout" | "server" | "client" | "validation";

/**
 * Error de API con información suficiente para que la interfaz pueda
 * distinguir "se cayó el servidor" de "tu conexión falló" y para mapear
 * errores por campo del formulario de contacto.
 */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly fieldErrors: Record<string, string>;

  constructor(
    kind: ApiErrorKind,
    message: string,
    options: { status?: number | null; fieldErrors?: Record<string, string> } = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = options.status ?? null;
    this.fieldErrors = options.fieldErrors ?? {};
  }

  /** Mensaje orientado al usuario final. */
  get userMessage(): string {
    switch (this.kind) {
      case "timeout":
        return "El servidor está tardando en arrancar. Espera un momento e inténtalo de nuevo.";
      case "network":
        return "No pudimos conectar con el servidor. Revisa tu conexión a internet.";
      case "server":
        return "El servidor tiene problemas en este momento. Inténtalo de nuevo más tarde.";
      case "validation":
        return "Revisa los datos del formulario e inténtalo de nuevo.";
      case "client":
      default:
        return "No se pudo completar la solicitud. Inténtalo de nuevo.";
    }
  }
}

function kindForStatus(status: number): ApiErrorKind {
  if (status >= 500) return "server";
  if (status === 422 || status === 400) return "validation";
  return "client";
}

/** Extrae errores por campo de una respuesta 422 estilo FastAPI. */
function extractFieldErrors(payload: unknown): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!payload || typeof payload !== "object") return errors;

  const detail = (payload as { detail?: unknown }).detail;
  const entries = Array.isArray(detail) ? detail : [];

  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as { loc?: unknown; msg?: unknown };
    const loc = Array.isArray(item.loc) ? item.loc : [];
    const field = loc.find(
      (part): part is string => typeof part === "string" && part !== "body"
    );
    const message = typeof item.msg === "string" ? item.msg : null;
    if (field && message) {
      errors[field] = message;
    }
  }

  return errors;
}

async function readErrorPayload(res: Response): Promise<unknown> {
  try {
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Utilidades de red                                                          */
/* -------------------------------------------------------------------------- */

async function fetchWithTimeout(url: string, options: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Ejecuta una petición a la API y normaliza los errores en `ApiError`.
 * `parse` permite transformar el cuerpo JSON de la respuesta.
 */
async function request<T>(
  url: string,
  options: RequestInit = {},
  parse: (payload: unknown) => T
): Promise<T> {
  let lastError: ApiError | null = null;

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      const res = await fetchWithTimeout(url, options);

      if (!res.ok) {
        const payload = await readErrorPayload(res);
        const fieldErrors = extractFieldErrors(payload);
        throw new ApiError(
          kindForStatus(res.status),
          `Error ${res.status}: ${res.statusText}`,
          { status: res.status, fieldErrors }
        );
      }

      let body: unknown;
      try {
        body = await res.json();
      } catch {
        throw new ApiError("server", "La respuesta del servidor no se pudo interpretar.", {
          status: res.status,
        });
      }

      return parse(body);
    } catch (error) {
      // Solo se reintentan los fallos transitorios (timeout o red).
      if (error instanceof ApiError && error.kind !== "timeout" && error.kind !== "network") {
        throw error;
      }

      lastError =
        error instanceof ApiError
          ? error
          : new ApiError("network", "No se pudo conectar con el servidor.");

      if (attempt < RETRY_DELAYS_MS.length) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
      }
    }
  }

  throw lastError ?? new ApiError("network", "No se pudo conectar con el servidor.");
}

/* -------------------------------------------------------------------------- */
/* Normalización                                                              */
/* -------------------------------------------------------------------------- */

function toNumber(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

/**
 * El backend puede serializar los decimales como string (Decimal de SQLAlchemy).
 * Se normalizan a number en la frontera para que el formateo y los cálculos
 * del carrito nunca produzcan `NaN`.
 */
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
  const pageSize = toNumber(payload.page_size) || items.length || MAX_PAGE_SIZE;
  const totalPages = toNumber(payload.total_pages) || (total > 0 ? Math.ceil(total / pageSize) : 1);

  return {
    items,
    total,
    page: toNumber(payload.page) || 1,
    page_size: pageSize,
    total_pages: Math.max(1, totalPages),
  };
}

/* -------------------------------------------------------------------------- */
/* Información de stock                                                       */
/* -------------------------------------------------------------------------- */

export interface StockInfo {
  /** `false` cuando la API no publica datos de stock. */
  known: boolean;
  inStock: boolean;
  /** Cantidad máxima disponible, si se conoce. */
  maxStock?: number;
}

/**
 * Determina la disponibilidad real de un producto.
 *
 * El endpoint público no expone `stock` ni `in_stock`, por lo que no se debe
 * afirmar "En stock" sin respaldo: cuando el dato no existe, `known` es
 * `false` y la interfaz omite la etiqueta de disponibilidad por completo.
 */
export function getStockInfo(
  product: Pick<Product, "stock" | "in_stock">
): StockInfo {
  if (typeof product.stock === "number" && Number.isFinite(product.stock)) {
    return {
      known: true,
      inStock: product.in_stock ?? product.stock > 0,
      maxStock: Math.max(0, Math.floor(product.stock)),
    };
  }

  if (typeof product.in_stock === "boolean") {
    return {
      known: true,
      inStock: product.in_stock,
      maxStock: product.in_stock ? undefined : 0,
    };
  }

  return { known: false, inStock: true };
}

/* -------------------------------------------------------------------------- */
/* Endpoints públicos                                                         */
/* -------------------------------------------------------------------------- */

export async function getProducts(
  skip = 0,
  limit = 20,
  search?: string,
  categoryId?: number,
  sortBy?: string,
  order?: string
): Promise<PaginatedProductsResponse> {
  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), MAX_PAGE_SIZE);
  const safeSkip = Math.max(0, Math.floor(skip));

  const params = new URLSearchParams({
    skip: String(safeSkip),
    limit: String(safeLimit),
  });
  if (search) params.set("search", search);
  if (categoryId !== undefined) params.set("category_id", String(categoryId));
  if (sortBy) params.set("sort_by", sortBy);
  if (order) params.set("order", order);

  return request(
    `${API_URL}/public/products?${params}`,
    {},
    (payload) => normalizeProducts(payload)
  );
}

/**
 * Descarga el catálogo completo paginando en bloques de `MAX_PAGE_SIZE`.
 *
 * Es necesario porque la API rechaza con HTTP 422 cualquier `limit` mayor a
 * 100, y porque la primera página nunca alcanza para contar productos por
 * categoría.
 */
export async function getAllProducts(): Promise<Product[]> {
  const first = await getProducts(0, MAX_PAGE_SIZE);
  if (first.total_pages <= 1) return first.items;

  const remaining = await Promise.all(
    Array.from({ length: first.total_pages - 1 }, (_, index) =>
      getProducts((index + 1) * MAX_PAGE_SIZE, MAX_PAGE_SIZE)
    )
  );

  return [...first.items, ...remaining.flatMap((response) => response.items)];
}

export async function getProduct(id: number): Promise<Product> {
  return request(`${API_URL}/public/products/${id}`, {}, (payload) =>
    normalizeProduct(payload as Product)
  );
}

export async function getCategories(): Promise<Category[]> {
  return request(`${API_URL}/public/categories`, {}, (payload) =>
    Array.isArray(payload) ? (payload as Category[]) : []
  );
}

export async function submitContactForm(
  data: ContactFormData
): Promise<ContactFormResponse> {
  return request(
    `${API_URL}/public/contact`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
    (payload) => payload as ContactFormResponse
  );
}
