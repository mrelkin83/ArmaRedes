'use client';

import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';

interface AnimatedNumberProps {
  value: number;
  className?: string;
  duration?: number;
}

/** Contador que sube suavemente hasta `value` (sin animación con reduced-motion). */
export function AnimatedNumber({ value, className, duration = 1.1 }: AnimatedNumberProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const format = (n: number) => Math.round(n).toLocaleString('es-CO');

    if (reduce) {
      node.textContent = format(value);
      previous.current = value;
      return;
    }

    const controls = animate(previous.current, value, {
      duration,
      ease: 'easeOut',
      onUpdate: (latest) => {
        node.textContent = format(latest);
      },
    });
    previous.current = value;
    return () => controls.stop();
  }, [value, reduce, duration]);

  return (
    <span ref={ref} className={className}>
      {Math.round(value).toLocaleString('es-CO')}
    </span>
  );
}
