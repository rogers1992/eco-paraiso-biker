import { NextRequest, NextResponse } from "next/server";
import { backendSubmitContactForm } from "@/lib/backend";
import type { ContactFormData } from "@/lib/backend";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<ContactFormData>;

    // Basic validation mirroring the FastAPI schema.
    const errors: Record<string, string> = {};
    if (!body.name?.trim()) errors.name = "El nombre es obligatorio.";
    if (!body.email?.trim()) {
      errors.email = "El correo es obligatorio.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      errors.email = "Ingresa un correo válido.";
    }
    if (!body.message?.trim()) errors.message = "El mensaje es obligatorio.";

    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        {
          detail: Object.entries(errors).map(([field, msg]) => ({
            loc: ["body", field],
            msg,
            type: "value_error",
          })),
        },
        { status: 422 }
      );
    }

    const result = await backendSubmitContactForm({
      name: body.name!.trim(),
      email: body.email!.trim(),
      phone: body.phone?.trim(),
      subject: body.subject?.trim(),
      message: body.message!.trim(),
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("[/api/contact] backend error:", error);
    const message = error instanceof Error ? error.message : "No se pudo enviar el mensaje.";
    return NextResponse.json({ message }, { status: 502 });
  }
}
