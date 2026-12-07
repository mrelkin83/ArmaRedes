'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSignature,
  Gift,
  MapPin,
  ShieldCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import {
  formatCOP,
  incentivesApi,
  incentivesErrorMessage,
  type IncentiveItem,
  type IncentivesStatus,
  type LedgerEntry,
  type Redemption,
  type RedemptionStatus,
} from '@/lib/api-incentives';
import { incentivesStatusKey, useIncentivesStatus } from '@/hooks/useIncentives';

const CATEGORY_LABEL: Record<string, string> = {
  OPERATIONAL_SUPPORT: 'Apoyo operativo',
  PERFORMANCE_BONUS: 'Bonificación por desempeño',
};

const STATUS_LABEL: Record<RedemptionStatus, string> = {
  PENDING: 'Pendiente',
  APPROVED: 'Aprobado',
  DELIVERED: 'Entregado',
  REJECTED: 'Rechazado',
  CANCELLED: 'Cancelado',
};

const LEDGER_LABEL: Record<LedgerEntry['reason'], string> = {
  VERIFIED_ACTIVITY: 'Tarea verificada',
  REDEMPTION_HOLD: 'Canje solicitado',
  REDEMPTION_REFUND: 'Devolución de canje',
  ADJUSTMENT: 'Ajuste',
};

const dateFmt = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
    : '';

function LegalNotice() {
  return (
    <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
      Los incentivos son pago por trabajo verificado; no dependen de tu voto ni del de nadie.
    </p>
  );
}

export default function IncentivosPage() {
  const user = useAuthStore((s) => s.user);
  const { data: status, isLoading, isError } = useIncentivesStatus();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 p-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError || !status || !user?.campaignId) {
    return (
      <div className="mx-auto max-w-3xl p-4">
        <Card className="flex items-center gap-3 p-6 text-sm">
          <AlertCircle className="h-5 w-5 text-destructive" />
          No pudimos cargar tus incentivos. Intenta de nuevo en un momento.
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 pb-24">
      <h1 className="flex items-center gap-2 text-2xl font-bold">
        <Wallet className="h-6 w-6" /> Incentivos
      </h1>

      {!status.enabled ? (
        <Card className="p-6 text-center text-muted-foreground">
          Esta campaña aún no tiene incentivos habilitados.
        </Card>
      ) : !status.agreement.myAcceptance ? (
        <Onboarding campaignId={user.campaignId} status={status} defaultName={user.fullName} />
      ) : (
        <Dashboard campaignId={user.campaignId} status={status} />
      )}

      <LegalNotice />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Onboarding: "Activista remunerado"
// ---------------------------------------------------------------------------

function Onboarding({
  campaignId,
  status,
  defaultName,
}: {
  campaignId: string;
  status: IncentivesStatus;
  defaultName?: string;
}) {
  const qc = useQueryClient();
  const template = status.agreement.activeTemplate;
  const [fullName, setFullName] = useState(defaultName ?? '');
  const [documentType, setDocumentType] = useState('CC');
  const [documentNumber, setDocumentNumber] = useState('');
  const [confirm, setConfirm] = useState(false);

  const accept = useMutation({
    mutationFn: () =>
      incentivesApi.accept(campaignId, {
        templateId: template!.id,
        fullName: fullName.trim(),
        documentType,
        documentNumber: documentNumber.trim(),
        confirm: true,
      }),
    onSuccess: () => {
      toast.success('Acuerdo firmado. ¡Ya eres activista remunerado!');
      qc.invalidateQueries({ queryKey: incentivesStatusKey(campaignId) });
    },
    onError: (e) => toast.error(incentivesErrorMessage(e, 'No pudimos registrar tu firma')),
  });

  const valid =
    !!template && fullName.trim().length >= 5 && documentNumber.trim().length >= 5 && confirm;

  const steps = [
    { icon: FileSignature, text: 'Aceptas el acuerdo de prestación de servicios por tareas.' },
    { icon: MapPin, text: 'Haces tareas de campo con foto y ubicación.' },
    {
      icon: CheckCircle2,
      text: 'Tu coordinador las aprueba y ganas puntos de trabajo canjeables.',
    },
  ];

  return (
    <div className="space-y-5">
      <Card className="space-y-4 p-5">
        <h2 className="text-lg font-semibold">Activista remunerado</h2>
        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="flex items-start gap-3 text-sm">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <s.icon className="h-4 w-4" />
              </span>
              <span className="pt-1">
                <strong>{i + 1}.</strong> {s.text}
              </span>
            </li>
          ))}
        </ol>
      </Card>

      {!template ? (
        <Card className="p-5 text-sm text-muted-foreground">
          La campaña aún no publicó el acuerdo. Vuelve más tarde.
        </Card>
      ) : (
        <Card className="space-y-4 p-5">
          <div>
            <h3 className="font-semibold">{template.title}</h3>
            <p className="text-xs text-muted-foreground">Versión {template.version}</p>
          </div>
          <div
            tabIndex={0}
            aria-label="Texto del acuerdo"
            className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-muted/30 p-3 text-sm"
          >
            {template.body}
          </div>

          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (valid) accept.mutate();
            }}
          >
            <label className="block text-sm">
              Nombre completo
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
                className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3"
              />
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="block text-sm">
                Tipo
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-2"
                >
                  <option value="CC">CC</option>
                  <option value="CE">CE</option>
                  <option value="TI">TI</option>
                  <option value="PEP">PEP</option>
                </select>
              </label>
              <label className="col-span-2 block text-sm">
                Número de documento
                <input
                  value={documentNumber}
                  onChange={(e) => setDocumentNumber(e.target.value.replace(/\s/g, ''))}
                  inputMode="numeric"
                  className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3"
                />
              </label>
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={confirm}
                onChange={(e) => setConfirm(e.target.checked)}
                className="mt-1 h-4 w-4"
              />
              Leí y acepto el acuerdo.
            </label>
            <Button type="submit" className="w-full" disabled={!valid || accept.isPending}>
              {accept.isPending ? 'Firmando…' : 'Firmar'}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Panel del activista con acuerdo vigente
// ---------------------------------------------------------------------------

function Dashboard({ campaignId, status }: { campaignId: string; status: IncentivesStatus }) {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<IncentiveItem | null>(null);

  const catalog = useQuery({
    queryKey: ['incentives-catalog', campaignId],
    queryFn: () => incentivesApi.getCatalog(campaignId),
  });
  const mine = useQuery({
    queryKey: ['incentives-mine', campaignId],
    queryFn: () => incentivesApi.getMine(campaignId),
  });
  const ledger = useQuery({
    queryKey: ['incentives-ledger', campaignId],
    queryFn: () => incentivesApi.getLedger(campaignId),
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: incentivesStatusKey(campaignId) });
    qc.invalidateQueries({ queryKey: ['incentives-catalog', campaignId] });
    qc.invalidateQueries({ queryKey: ['incentives-mine', campaignId] });
    qc.invalidateQueries({ queryKey: ['incentives-ledger', campaignId] });
  };

  const redeem = useMutation({
    mutationFn: (itemId: string) => incentivesApi.redeem(campaignId, itemId),
    onSuccess: () => {
      toast.success('Canje solicitado. Tu coordinador lo revisará.');
      setSelected(null);
      refresh();
    },
    onError: (e) => toast.error(incentivesErrorMessage(e, 'No pudimos solicitar el canje')),
  });

  const cancel = useMutation({
    mutationFn: (id: string) => incentivesApi.cancel(campaignId, id),
    onSuccess: () => {
      toast.success('Canje cancelado. Te devolvimos los puntos.');
      refresh();
    },
    onError: (e) => toast.error(incentivesErrorMessage(e, 'No pudimos cancelar el canje')),
  });

  const usedPct =
    status.monthlyCapCOP > 0 ? (status.monthUsedCOP / status.monthlyCapCOP) * 100 : 100;
  const remainingCap = Math.max(0, status.monthlyCapCOP - status.monthUsedCOP);

  /** Motivo por el que no se puede canjear un ítem (null = se puede). */
  const blockReason = (item: IncentiveItem): string | null => {
    if (status.blackoutActive) return 'Canjes bloqueados temporalmente';
    if (status.balance < item.workPointsCost) return 'Puntos de trabajo insuficientes';
    if (item.unitValueCOP > remainingCap) return 'Supera tu tope mensual';
    if (item.stock !== null && item.stock < 1) return 'Agotado';
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Saldo: estilo distinto al de los puntos de juego */}
      <Card className="border-0 bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white">
        <p className="flex items-center gap-2 text-sm text-emerald-100">
          <Wallet className="h-4 w-4" /> Puntos de trabajo
        </p>
        <p className="mt-1 text-4xl font-bold tabular-nums">{status.balance}</p>
        <p className="mt-1 text-xs text-emerald-100">
          Se ganan solo con tareas verificadas. No son los puntos del juego.
        </p>
        <div className="mt-4 space-y-1">
          <div className="flex justify-between text-xs text-emerald-50">
            <span>Usado este mes</span>
            <span>
              {formatCOP(status.monthUsedCOP)} de {formatCOP(status.monthlyCapCOP)}
            </span>
          </div>
          <Progress value={usedPct} className="h-2 bg-white/20" indicatorClassName="bg-white" />
        </div>
      </Card>

      {status.blackoutActive && (
        <Card className="flex items-start gap-2 border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          Los canjes están bloqueados temporalmente
          {status.blackoutEnd ? ` hasta el ${dateFmt(status.blackoutEnd)}` : ''}.
        </Card>
      )}

      {/* Tareas que cuentan */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Tareas que cuentan</h2>
        <p className="text-sm text-muted-foreground">
          Necesitan foto, ubicación y la aprobación de tu coordinador.
        </p>
        {status.paidTaskTypes.length === 0 ? (
          <Card className="p-4 text-sm text-muted-foreground">
            Aún no hay tareas pagables configuradas.
          </Card>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {status.paidTaskTypes.map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
              >
                <span>{t.name}</span>
                <Badge variant="success">+{t.workPoints} pts</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Catálogo */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Catálogo</h2>
        {catalog.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : (catalog.data ?? []).length === 0 ? (
          <Card className="p-4 text-sm text-muted-foreground">
            Todavía no hay ítems disponibles.
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {(catalog.data ?? []).map((item) => {
              const reason = blockReason(item);
              return (
                <Card key={item.id} className="flex flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold">{item.name}</h3>
                    <Badge variant="secondary">{CATEGORY_LABEL[item.category]}</Badge>
                  </div>
                  {item.description && (
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  )}
                  <div className="mt-auto flex items-center justify-between text-sm">
                    <span>{formatCOP(item.unitValueCOP)}</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {item.workPointsCost} pts
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {item.stock === null ? 'Sin límite de existencias' : `Quedan ${item.stock}`}
                  </p>
                  <Button size="sm" disabled={!!reason} onClick={() => setSelected(item)}>
                    <Gift className="h-4 w-4" /> Canjear
                  </Button>
                  {reason && <p className="text-xs text-destructive">{reason}</p>}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Mis canjes */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Mis canjes</h2>
        {mine.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (mine.data ?? []).length === 0 ? (
          <Card className="p-4 text-sm text-muted-foreground">Aún no has canjeado nada.</Card>
        ) : (
          <ul className="space-y-3">
            {(mine.data ?? []).map((r) => (
              <RedemptionCard
                key={r.id}
                r={r}
                cancelling={cancel.isPending}
                onCancel={() => cancel.mutate(r.id)}
              />
            ))}
          </ul>
        )}
      </section>

      {/* Historial */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Historial de puntos de trabajo</h2>
        {ledger.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (ledger.data ?? []).length === 0 ? (
          <Card className="p-4 text-sm text-muted-foreground">Sin movimientos todavía.</Card>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {(ledger.data ?? []).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{LEDGER_LABEL[e.reason]}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {e.note ? `${e.note} · ` : ''}
                    {dateFmt(e.createdAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={cn(
                      'font-semibold tabular-nums',
                      e.amount >= 0 ? 'text-emerald-600' : 'text-destructive',
                    )}
                  >
                    {e.amount > 0 ? '+' : ''}
                    {e.amount}
                  </p>
                  <p className="text-xs text-muted-foreground">Saldo {e.balanceAfter}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BottomSheet
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Confirmar canje"
      >
        {selected && (
          <div className="space-y-4 px-4 pb-4">
            <p className="text-sm">
              Vas a canjear <strong>{selected.name}</strong> ({formatCOP(selected.unitValueCOP)}) por{' '}
              <strong>{selected.workPointsCost} puntos de trabajo</strong>. Un coordinador debe
              aprobarlo; si lo rechaza o lo cancelas, te devolvemos los puntos.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setSelected(null)}>
                Volver
              </Button>
              <Button
                className="flex-1"
                disabled={redeem.isPending}
                onClick={() => redeem.mutate(selected.id)}
              >
                {redeem.isPending ? 'Enviando…' : 'Confirmar canje'}
              </Button>
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}

function RedemptionCard({
  r,
  onCancel,
  cancelling,
}: {
  r: Redemption;
  onCancel: () => void;
  cancelling: boolean;
}) {
  const failed = r.status === 'REJECTED' || r.status === 'CANCELLED';
  const steps = [
    { label: 'Solicitado', at: r.requestedAt, done: true },
    {
      label: failed ? STATUS_LABEL[r.status] : 'Aprobado',
      at: r.reviewedAt,
      done: failed || r.status === 'APPROVED' || r.status === 'DELIVERED',
    },
    ...(failed ? [] : [{ label: 'Entregado', at: r.deliveredAt, done: r.status === 'DELIVERED' }]),
  ];

  return (
    <li className="rounded-lg border border-border p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{r.itemName}</p>
          <p className="text-xs text-muted-foreground">
            {formatCOP(r.unitValueCOP)} · {r.workPointsSpent} pts
          </p>
        </div>
        <Badge
          variant={
            r.status === 'DELIVERED' || r.status === 'APPROVED'
              ? 'success'
              : failed
                ? 'destructive'
                : 'warning'
          }
        >
          {STATUS_LABEL[r.status]}
        </Badge>
      </div>

      <ol className="mt-3 space-y-2">
        {steps.map((s, i) => (
          <li key={i} className="flex items-center gap-2 text-xs">
            {s.done ? (
              failed && i === 1 ? (
                <XCircle className="h-4 w-4 text-destructive" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              )
            ) : (
              <Clock className="h-4 w-4 text-muted-foreground" />
            )}
            <span className={cn(!s.done && 'text-muted-foreground')}>
              {s.label}
              {s.at ? ` · ${dateFmt(s.at)}` : ''}
            </span>
          </li>
        ))}
      </ol>

      {r.reviewNote && (
        <p className="mt-2 text-xs text-muted-foreground">Nota: {r.reviewNote}</p>
      )}
      {r.status === 'PENDING' && (
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          disabled={cancelling}
          onClick={onCancel}
        >
          Cancelar canje
        </Button>
      )}
    </li>
  );
}
