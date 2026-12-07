'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button, ButtonProps } from '@/components/ui/button';
import { useAuthStore } from '@/store/authStore';
import { shareApi } from '@/lib/api-share';

export type ShareKind = 'rank' | 'badge' | 'streak' | 'league';

export interface ShareAchievementButtonProps {
  kind: ShareKind;
  title: string;
  subtitle?: string;
  color?: string;
  /** Texto del mensaje; el enlace de invitación se agrega al final. */
  message: string;
  label?: string;
  variant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  className?: string;
}

export function useMyReferralLink() {
  const campaignId = useAuthStore((s) => s.user?.campaignId);
  return useQuery({
    queryKey: ['referral-link', campaignId],
    queryFn: () => shareApi.getMyLink(campaignId as string),
    enabled: !!campaignId,
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
}

export function buildCardUrl(params: {
  kind: ShareKind;
  title: string;
  subtitle?: string;
  name: string;
  color?: string;
  code?: string;
}): string {
  const q = new URLSearchParams({ kind: params.kind, title: params.title, name: params.name });
  if (params.subtitle) q.set('subtitle', params.subtitle);
  if (params.color && /^#[0-9a-fA-F]{6}$/.test(params.color)) q.set('color', params.color);
  if (params.code) q.set('code', params.code);
  return `/api/share/card?${q.toString()}`;
}

async function fetchCardBlob(url: string): Promise<Blob | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.blob();
  } catch {
    return null;
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function ShareAchievementButton({
  kind,
  title,
  subtitle,
  color,
  message,
  label = 'Compartir',
  variant = 'outline',
  size = 'default',
  className,
}: ShareAchievementButtonProps) {
  const user = useAuthStore((s) => s.user);
  const link = useMyReferralLink();
  const [busy, setBusy] = useState(false);

  const handleShare = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const url = link.data?.url ?? (await link.refetch()).data?.url ?? window.location.origin;
      const code = link.data?.code ?? undefined;
      const text = `${message}\n\nÚnete a mi red: ${url}`;
      const firstName = (user?.fullName ?? 'Activista').split(' ')[0];

      const blob = await fetchCardBlob(
        buildCardUrl({ kind, title, subtitle, name: firstName, color, code })
      );

      // 1) Imagen + texto (historias de WhatsApp / Instagram)
      if (blob && typeof navigator.canShare === 'function') {
        const file = new File([blob], 'logro.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], text, url });
            return;
          } catch (error) {
            if ((error as Error)?.name === 'AbortError') return;
          }
        }
      }

      // 2) Solo texto + enlace
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({ text, url });
          return;
        } catch (error) {
          if ((error as Error)?.name === 'AbortError') return;
        }
      }

      // 3) Descargar imagen y copiar enlace
      if (blob) downloadBlob(blob, 'logro.png');
      try {
        await navigator.clipboard.writeText(text);
        toast.success(blob ? 'Imagen descargada y mensaje copiado' : 'Mensaje copiado');
      } catch {
        toast.error('No pudimos compartir. Copia este enlace: ' + url);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      onClick={handleShare}
      disabled={busy}
      aria-busy={busy}
    >
      <Share2 className="h-4 w-4" />
      {busy ? 'Preparando…' : label}
    </Button>
  );
}
