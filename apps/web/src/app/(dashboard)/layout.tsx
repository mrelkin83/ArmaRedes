'use client';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  // En el render de hidratación zustand entrega el estado inicial (sin sesión),
  // aunque la sesión ya esté en localStorage. Sin esperar al montaje, el efecto
  // redirigía a /login en cada recarga o apertura de la PWA.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !useAuthStore.getState().isAuthenticated) {
      router.replace('/login');
    }
  }, [mounted, isAuthenticated, router]);

  if (!mounted || !isAuthenticated) {
    return <div>Cargando...</div>;
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}
