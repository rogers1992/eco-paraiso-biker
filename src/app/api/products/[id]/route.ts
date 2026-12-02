import { NextRequest, NextResponse } from "next/server";
import { backendGetProduct } from "@/lib/backend";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const productId = Number(id);

  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ message: "ID inválido" }, { status: 400 });
  }

  try {
    const product = await backendGetProduct(productId);
    return NextResponse.json(product);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Producto no encontrado";
    const status = message.includes("404") ? 404 : 502;
    return NextResponse.json({ message }, { status });
  }
}
