import { cn } from '@/lib/utils';

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

interface AvatarProps {
  name: string;
  /** Color del rango del usuario: se pinta como anillo */
  color?: string | null;
  className?: string;
}

/** Avatar con iniciales y anillo del color del rango. */
export function Avatar({ name, color, className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-foreground ring-2 ring-offset-2 ring-offset-card',
        className
      )}
      style={{ ['--tw-ring-color' as string]: color ?? 'hsl(var(--border))' }}
    >
      {initialsOf(name)}
    </span>
  );
}
