'use client';

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun, SunMedium } from 'lucide-react';

const order = ['dark', 'light', 'field'] as const;
type ThemeName = (typeof order)[number];

const meta: Record<
  ThemeName,
  { label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  dark: { label: 'Oscuro', Icon: Moon },
  light: { label: 'Claro', Icon: Sun },
  field: { label: 'Campo', Icon: SunMedium },
};

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);

  // Evita desajuste de hidratación: reserva el espacio hasta montar.
  if (!mounted) return <div className="h-9 w-9" />;

  const current: ThemeName = order.includes(theme as ThemeName) ? (theme as ThemeName) : 'dark';
  const next = order[(order.indexOf(current) + 1) % order.length];
  const { label, Icon } = meta[current];

  return (
    <button
      onClick={() => setTheme(next)}
      title={`Tema: ${label} (clic para cambiar)`}
      aria-label={`Cambiar tema (actual: ${label})`}
      className="rounded-lg p-2 text-muted hover:bg-surface-hover hover:text-foreground cursor-pointer transition-colors"
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
