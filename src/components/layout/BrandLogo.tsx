import Image from "next/image";

interface BrandLogoProps {
  /**
   * La altura del logo en CSS px. 44 es el punto óptimo para el navbar de
   * h-16 (64px): deja 10px de padding arriba y abajo.
   * La palabra "PARAÍSO BIKER" queda con cap height ~12px (legible).
   */
  height?: number;
  className?: string;
  /** Precarga el logo (útil en el navbar, que está above the fold). */
  priority?: boolean;
}

// Las dimensiones reales del archivo en public/logo.png (generado desde
// public/logo.jpg a 1564×502, fondo blanco → transparente, paleta 128).
const INTRINSIC_WIDTH = 1564;
const INTRINSIC_HEIGHT = 502;

export function BrandLogo({
  height = 44,
  className,
  priority = false,
}: BrandLogoProps) {
  // Calcular el ancho exacto para mantener el aspect ratio
  const width = Math.round((height * INTRINSIC_WIDTH) / INTRINSIC_HEIGHT);

  return (
    <div
      className={className}
      style={{ position: "relative", width: `${width}px`, height: `${height}px` }}
    >
      <Image
        src="/logo.png"
        alt="Paraiso Biker"
        fill
        priority={priority}
        sizes="(max-width: 768px) 40vw, 140px"
        style={{ objectFit: "contain" }}
      />
    </div>
  );
}
