'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { toast } from 'sonner';
import { AlertCircle, Copy, Download, MessageCircle, RefreshCw, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/store/authStore';
import { shareApi } from '@/lib/api-share';
import { useMyReferralLink } from '@/components/share/ShareAchievementButton';

export default function InvitarPage() {
  const campaignId = useAuthStore((s) => s.user?.campaignId);
  const link = useMyReferralLink();
  const stats = useQuery({
    queryKey: ['referral-stats', campaignId],
    queryFn: () => shareApi.getMyLinkStats(campaignId as string),
    enabled: !!campaignId,
    refetchOnWindowFocus: true,
  });

  const [qr, setQr] = useState<string>('');
  const [message, setMessage] = useState('');

  const url = link.data?.url;

  useEffect(() => {
    if (!url) return;
    setMessage(
      (current) =>
        current || `¡Hola! Te invito a unirte a mi red en ArmaRedes. Regístrate aquí: ${url}`
    );
    QRCode.toDataURL(url, { errorCorrectionLevel: 'M', margin: 2, width: 720 })
      .then(setQr)
      .catch(() => toast.error('No pudimos generar el código QR'));
  }, [url]);

  const copyLink = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Enlace copiado');
    } catch {
      toast.error('No pudimos copiar. Mantén presionado el enlace para copiarlo.');
    }
  };

  const downloadQr = () => {
    if (!qr) return;
    const a = document.createElement('a');
    a.href = qr;
    a.download = 'mi-qr-armaredes.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  if (link.isLoading) {
    return (
      <div className="mx-auto max-w-md space-y-4" aria-busy="true" aria-label="Cargando">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="aspect-square w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    );
  }

  if (link.isError || !url) {
    return (
      <Card className="mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center">
        <AlertCircle className="h-10 w-10 text-muted-foreground" />
        <p className="font-semibold">No pudimos cargar tu enlace de invitación</p>
        <Button variant="outline" onClick={() => link.refetch()}>
          <RefreshCw className="h-4 w-4" />
          Reintentar
        </Button>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Invita a tu gente</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Comparte tu enlace personal. Todos los que se registren con él quedan en tu red.
        </p>
      </div>

      <Card className="flex flex-col items-center gap-3 p-5">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qr}
            alt="Código QR de tu enlace de invitación"
            className="aspect-square w-full max-w-xs rounded-lg bg-white p-2"
          />
        ) : (
          <Skeleton className="aspect-square w-full max-w-xs rounded-lg" />
        )}
        <p className="break-all text-center text-sm text-muted-foreground">{url}</p>
        <div className="grid w-full grid-cols-2 gap-2">
          <Button variant="outline" onClick={copyLink}>
            <Copy className="h-4 w-4" />
            Copiar enlace
          </Button>
          <Button variant="outline" onClick={downloadQr} disabled={!qr}>
            <Download className="h-4 w-4" />
            Descargar QR
          </Button>
        </div>
      </Card>

      <Card className="space-y-3 p-5">
        <label htmlFor="msg" className="text-sm font-medium">
          Mensaje para WhatsApp
        </label>
        <textarea
          id="msg"
          rows={4}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <Button
          size="lg"
          className="w-full bg-[#25D366] text-white hover:bg-[#1fb957]"
          onClick={() =>
            window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener')
          }
        >
          <MessageCircle className="h-5 w-5" />
          Compartir por WhatsApp
        </Button>
      </Card>

      <Card className="flex items-center gap-4 p-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Users className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">Personas que se unieron con tu enlace</p>
          {stats.isLoading ? (
            <Skeleton className="mt-1 h-7 w-16" />
          ) : stats.isError || !stats.data ? (
            <p className="text-sm">No disponible</p>
          ) : (
            <p className="text-2xl font-bold tabular-nums">
              {stats.data.joined}
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                +{stats.data.joinedThisWeek} esta semana
              </span>
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
