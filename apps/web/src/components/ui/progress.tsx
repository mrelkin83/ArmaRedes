'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Valor de 0 a 100 */
  value: number;
  /** Color CSS del relleno; por defecto el color primario */
  color?: string;
  indicatorClassName?: string;
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value, color, indicatorClassName, ...props }, ref) => {
    const reduce = useReducedMotion();
    const pct = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));

    return (
      <div
        ref={ref}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        className={cn('relative h-3 w-full overflow-hidden rounded-full bg-secondary', className)}
        {...props}
      >
        <motion.div
          className={cn('h-full rounded-full bg-primary', indicatorClassName)}
          style={color ? { backgroundColor: color } : undefined}
          initial={reduce ? false : { width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={reduce ? { duration: 0 } : { duration: 0.9, ease: 'easeOut' }}
        />
      </div>
    );
  },
);
Progress.displayName = 'Progress';

export { Progress };
