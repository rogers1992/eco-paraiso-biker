import { NextResponse } from "next/server";
import { backendGetCategories } from "@/lib/backend";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await backendGetCategories();
    return NextResponse.json(categories);
  } catch (error) {
    console.error("[/api/categories] backend error:", error);
    return NextResponse.json([], { status: 502 });
  }
}
