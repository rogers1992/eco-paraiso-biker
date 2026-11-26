"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  /** Retraso en segundos para escalonar animaciones dentro de la misma vista. */
  delay?: number;
  /** Desplazamiento vertical inicial en píxeles. */
  distance?: number;
  /** Fracción del elemento que debe verse para activar la animación. */
  amount?: number;
  className?: string;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/**
 * Revela su contenido al entrar en el viewport.
 *
 * El texto se renderiza en el HTML (los buscadores lo leen igual), pero con
 * `opacity: 0` hasta que la sección entra en pantalla. Si el JavaScript no
 * llega a ejecutarse, el `<noscript>` de `layout.tsx` lo deja visible.
 *
 * La preferencia `prefers-reduced-motion` la aplica globalmente el
 * `MotionProvider` (`MotionConfig reducedMotion="user"`): se conserva el
 * desvanecido y se elimina el movimiento.
 */
export function Reveal({
  children,
  delay = 0,
  distance = 28,
  amount = 0.15,
  className,
}: RevealProps) {
  return (
    <motion.div
      data-reveal=""
      className={className}
      initial={{ opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.55, ease: EASE_OUT, delay }}
    >
      {children}
    </motion.div>
  );
}
