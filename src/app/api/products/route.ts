import { NextRequest, NextResponse } from "next/server";
import { backendGetProducts } from "@/lib/backend";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;

  const skip = Math.max(0, Number(params.get("skip") ?? "0"));
  const limit = Math.min(
    Math.max(1, Number(params.get("limit") ?? "20")),
    100
  );
  const search = params.get("search") ?? undefined;
  const categoryIdRaw = params.get("category_id");
  const categoryId = categoryIdRaw ? Number(categoryIdRaw) : undefined;
  const sortBy = params.get("sort_by") ?? undefined;
  const order = params.get("order") ?? undefined;

  try {
    const data = await backendGetProducts(
      skip,
      limit,
      search,
      Number.isFinite(categoryId) ? categoryId : undefined,
      sortBy,
      order
    );
    return NextResponse.json(data);
  } catch (error) {
    console.error("[/api/products] backend error:", error);
    return NextResponse.json(
      { items: [], total: 0, page: 1, page_size: limit, total_pages: 0 },
      { status: 502 }
    );
  }
}
