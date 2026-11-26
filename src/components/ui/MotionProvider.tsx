"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

/**
 * Configuración global de animaciones.
 *
 * `reducedMotion="user"` hace que framer-motion respete la preferencia del
 * sistema: si la persona pidió menos movimiento, las animaciones de
 * transformación (desplazamientos) se omiten y solo queda el desvanecido.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
