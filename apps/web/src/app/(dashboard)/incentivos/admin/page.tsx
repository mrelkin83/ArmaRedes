'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertCircle, Download, Lock, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import {
  formatCOP,
  incentivesApi,
  incentivesErrorMessage,
  type IncentiveCategory,
  type IncentiveItem,
  type PaidTypeRow,
  type Redemption,
  type RedemptionStatus,
} from '@/lib/api-incentives';

const TABS = [
  { id: 'config', label: 'Configuración' },
  { id: 'agreement', label: 'Acuerdo' },
  { id: 'tasks', label: 'Tareas pagables' },
  { id: 'catalog', label: 'Catálogo' },
  { id: 'redemptions', label: 'Canjes' },
  { id: 'export', label: 'Exportar' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const CATEGORY_LABEL: Record<IncentiveCategory, string> = {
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

const dateFmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

/** ISO -> valor para <input type="datetime-local"> en hora local. */
const toLocalInput = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const inputCls = 'mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm';

export default function IncentivosAdminPage() {
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<TabId>('config');
  const role = user?.role;
  const campaignId = user?.campaignId;

  const allowed =
    !!role && ['CAMPAIGN_ADMIN', 'COMANDO_CENTRAL', 'AUDITOR', 'SUPER_ADMIN'].includes(role);
  const isAdmin = role === 'CAMPAIGN_ADMIN' || role === 'SUPER_ADMIN';
  const canManage = isAdmin || role === 'COMANDO_CENTRAL';

  if (!allowed || !campaignId) {
    return (
      <div className="mx-auto max-w-3xl p-4">
        <Card className="p-6 text-center text-muted-foreground">
          No tienes acceso a la administración de incentivos.
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 pb-24">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Incentivos · Administración</h1>
        {role === 'AUDITOR' && (
          <Badge variant="secondary">
            <Lock className="h-3 w-3" /> Solo lectura
          </Badge>
        )}
      </div>

      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors',
              tab === t.id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'config' && <ConfigTab campaignId={campaignId} editable={isAdmin} />}
      {tab === 'agreement' && <AgreementTab campaignId={campaignId} editable={isAdmin} />}
      {tab === 'tasks' && <TasksTab campaignId={campaignId} editable={isAdmin} />}
      {tab === 'catalog' && <CatalogTab campaignId={campaignId} editable={canManage} />}
      {tab === 'redemptions' && <RedemptionsTab campaignId={campaignId} editable={canManage} />}
      {tab === 'export' && <ExportTab campaignId={campaignId} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Configuración
// ---------------------------------------------------------------------------

function ConfigTab({ campaignId, editable }: { campaignId: string; editable: boolean }) {
  const qc = useQueryClient();
  const settings = useQuery({
    queryKey: ['incentives-admin-settings', campaignId],
    queryFn: () => incentivesApi.getSettings(campaignId),
  });
  const [cap, setCap] = useState('300000');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [legal, setLegal] = useState(false);

  useEffect(() => {
    if (!settings.data) return;
    setCap(String(settings.data.monthlyCapCOP));
    setStart(toLocalInput(settings.data.blackoutStart));
    setEnd(toLocalInput(settings.data.blackoutEnd));
  }, [settings.data]);

  const save = useMutation({
    mutationFn: (input: Parameters<typeof incentivesApi.updateSettings>[1]) =>
      incentivesApi.updateSettings(campaignId, input),
    onSuccess: () => {
      toast.success('Configuración guardada');
      setConfirmOpen(false);
      setLegal(false);
      qc.invalidateQueries({ queryKey: ['incentives-admin-settings', campaignId] });
      qc.invalidateQueries({ queryKey: ['incentives-status'] });
    },
    onError: (e) => toast.error(incentivesErrorMessage(e, 'No pudimos guardar')),
  });

  if (settings.isLoading) return <Skeleton className="h-48 w-full" />;
  const s = settings.data;
  if (!s) return <Card className="p-4 text-sm">No pudimos cargar la configuración.</Card>;

  const limits = () => ({
    monthlyCapCOP: Number(cap) || 0,
    blackoutStart: start ? new Date(start).toISOString() : null,
    blackoutEnd: end ? new Date(end).toISOString() : null,
  });

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Módulo de incentivos</h2>
            <p className="text-sm text-muted-foreground">
              {s.enabled ? 'Habilitado' : 'Deshabilitado'}
              {s.legalReviewConfirmedAt &&
                ` · revisión legal confirmada el ${dateFmt(s.legalReviewConfirmedAt)}`}
            </p>
          </div>
          <Badge variant={s.enabled ? 'success' : 'secondary'}>
            {s.enabled ? 'Activo' : 'Inactivo'}
          </Badge>
        </div>
        {editable &&
          (s.enabled ? (
            <Button variant="outline" onClick={() => save.mutate({ enabled: false })}>
              Deshabilitar
            </Button>
          ) : (
            <Button onClick={() => setConfirmOpen(true)}>Habilitar incentivos</Button>
          ))}
      </Card>

      <Card className="space-y-3 p-5">
        <h2 className="font-semibold">Límites</h2>
        <label className="block text-sm">
          Tope mensual por persona (COP)
          <input
            type="number"
            min={0}
            step={1000}
            value={cap}
            disabled={!editable}
            onChange={(e) => setCap(e.target.value)}
            className={inputCls}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Bloqueo desde (p. ej. jornada electoral)
            <input
              type="datetime-local"
              value={start}
              disabled={!editable}
              onChange={(e) => setStart(e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="block text-sm">
            Bloqueo hasta
            <input
              type="datetime-local"
              value={end}
              disabled={!editable}
              onChange={(e) => setEnd(e.target.value)}
              className={inputCls}
            />
          </label>
        </div>
        <p className="text-xs text-muted-foreground">
          Durante el bloqueo no se pueden solicitar ni aprobar canjes.
        </p>
        {editable && (
          <Button disabled={save.isPending} onClick={() => save.mutate(limits())}>
            Guardar límites
          </Button>
        )}
      </Card>

      <BottomSheet
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Habilitar incentivos"
      >
        <div className="space-y-4 px-4 pb-4">
          <p className="flex items-start gap-2 text-sm">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            Los incentivos solo pagan trabajo de campo verificado. Nunca votos, apoyo político ni
            reclutamiento.
          </p>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={legal}
              onChange={(e) => setLegal(e.target.checked)}
              className="mt-1 h-4 w-4"
            />
            Confirmo que el abogado de la campaña revisó y aprobó este esquema
          </label>
          <Button
            className="w-full"
            disabled={!legal || save.isPending}
            onClick={() => save.mutate({ ...limits(), enabled: true, legalReviewConfirmed: true })}
          >
            Habilitar
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Acuerdo
// ---------------------------------------------------------------------------

function AgreementTab({ campaignId, editable }: { campaignId: string; editable: boolean }) {
  const qc = useQueryClient();
  const templates = useQuery({
    queryKey: ['incentives-templates', campaignId],
    queryFn: () => incentivesApi.getTemplates(campaignId),
  });
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const create = useMutation({
    mutationFn: () => incentivesApi.createTemplate(campaignId, { title: title.trim(), body }),
    onSuccess: () => {
      toast.success('Nueva versión publicada. Los activistas deberán volver a aceptarla.');
      setCreating(false);
      qc.invalidateQueries({ queryKey: ['incentives-templates', campaignId] });
      qc.invalidateQueries({ queryKey: ['incentives-status'] });
    },
    onError: (e) => toast.error(incentivesErrorMessage(e, 'No pudimos publicar el acuerdo')),
  });

  if (templates.isLoading) return <Skeleton className="h-48 w-full" />;
  const list = templates.data ?? [];
  const active = list.find((t) => t.active);

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">
            {active ? `${active.title} · versión ${active.version}` : 'Sin acuerdo activo'}
          </h2>
          {editable && (
            <Button
              size="sm"
              onClick={() => {
                setTitle(active?.title ?? '');
                setBody(active?.body ?? '');
                setCreating(true);
              }}
            >
              <Plus className="h-4 w-4" /> Nueva versión
            </Button>
          )}
        </div>
        {active && (
          <div className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-muted/30 p-3 text-sm">
            {active.body}
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Al crear una nueva versión, las aceptaciones anteriores dejan de ser vigentes y cada
          activista debe firmar de nuevo.
        </p>
      </Card>

      {list.length > 1 && (
        <Card className="p-5">
          <h3 className="mb-2 text-sm font-semibold">Versiones anteriores</h3>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {list
              .filter((t) => !t.active)
              .map((t) => (
                <li key={t.id}>
                  Versión {t.version} · {t.title} · {dateFmt(t.createdAt ?? null)}
                </li>
              ))}
          </ul>
        </Card>
      )}

      <BottomSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="Nueva versión del acuerdo"
      >
        <div className="space-y-3 px-4 pb-4">
          <label className="block text-sm">
            Título
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
          </label>
          <label className="block text-sm">
            Texto del acuerdo
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={12}
              className="mt-1 w-full rounded-lg border border-input bg-background p-3 text-sm"
            />
          </label>
          <Button
            className="w-full"
            disabled={title.trim().length < 3 || body.length < 50 || create.isPending}
            onClick={() => create.mutate()}
          >
            Publicar versión
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tareas pagables
// ---------------------------------------------------------------------------

function TasksTab({ campaignId, editable }: { campaignId: string; editable: boolean }) {
  const qc = useQueryClient();
  const types = useQuery({
    queryKey: ['incentives-activity-types', campaignId],
    queryFn: () => incentivesApi.getActivityTypes(campaignId),
  });
  const [points, setPoints] = useState<Record<string, string>>({});

  const set = useMutation({
    mutationFn: (v: { row: PaidTypeRow; isPaidWork: boolean; workPoints: number }) =>
      incentivesApi.setPaidWork(campaignId, v.row.id, {
        isPaidWork: v.isPaidWork,
        workPoints: v.workPoints,
      }),
    onSuccess: () => {
      toast.success('Tarea actualizada');
      qc.invalidateQueries({ queryKey: ['incentives-activity-types', campaignId] });
      qc.invalidateQueries({ queryKey: ['incentives-status'] });
    },
    onError: (e) => toast.error(incentivesErrorMessage(e, 'No pudimos actualizar la tarea')),
  });

  if (types.isLoading) return <Skeleton className="h-48 w-full" />;

  return (
    <Card className="overflow-x-auto p-0">
      <table className="w-full text-sm">
        <thead className="border-b border-border text-left text-xs text-muted-foreground">
          <tr>
            <th className="p-3">Tipo de actividad</th>
            <th className="p-3">Pagable</th>
            <th className="p-3">Puntos de trabajo</th>
          </tr>
        </thead>
        <tbody>
          {(types.data ?? []).map((row) => {
            const value = points[row.id] ?? String(row.workPoints || 10);
            const n = Number(value);
            return (
              <tr key={row.id} className="border-b border-border last:border-0">
                <td className="p-3">
                  <p className="font-medium">{row.name}</p>
                  <p className="text-xs text-muted-foreground">{row.code}</p>
                  {row.paidWorkForbidden && (
                    <p className="mt-1 flex items-start gap-1 text-xs text-destructive">
                      <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
                      No puede pagarse: los tipos de reclutamiento o de voto están prohibidos (art.
                      390 C.P.).
                    </p>
                  )}
                </td>
                <td className="p-3">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label={`Pagable: ${row.name}`}
                    checked={row.isPaidWork}
                    disabled={!editable || row.paidWorkForbidden || set.isPending}
                    onChange={(e) =>
                      set.mutate({
                        row,
                        isPaidWork: e.target.checked,
                        workPoints: Number.isFinite(n) && n > 0 ? n : 10,
                      })
                    }
                    className="h-5 w-5"
                  />
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      value={value}
                      disabled={!editable || row.paidWorkForbidden}
                      onChange={(e) => setPoints((p) => ({ ...p, [row.id]: e.target.value }))}
                      className="h-9 w-20 rounded-lg border border-input bg-background px-2"
                    />
                    {editable && row.isPaidWork && n !== row.workPoints && n > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => set.mutate({ row, isPaidWork: true, workPoints: n })}
                      >
                        Guardar
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Catálogo
// ---------------------------------------------------------------------------

interface ItemForm {
  id?: string;
  name: string;
  description: string;
  category: IncentiveCategory;
  unitValueCOP: string;
  workPointsCost: string;
  stock: string;
  active: boolean;
}

const emptyForm: ItemForm = {
  name: '',
  description: '',
  category: 'OPERATIONAL_SUPPORT',
  unitValueCOP: '',
  workPointsCost: '',
  stock: '',
  active: true,
};

function CatalogTab({ campaignId, editable }: { campaignId: string; editable: boolean }) {
  const qc = useQueryClient();
  const items = useQuery({
    queryKey: ['incentives-catalog-all', campaignId],
    queryFn: () => incentivesApi.getCatalogAll(campaignId),
  });
  const [form, setForm] = useState<ItemForm | null>(null);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['incentives-catalog-all', campaignId] });
    qc.invalidateQueries({ queryKey: ['incentives-catalog', campaignId] });
  };

  const save = useMutation({
    mutationFn: (f: ItemForm) => {
      const payload = {
        name: f.name.trim(),
        description: f.description.trim() || undefined,
        category: f.category,
        unitValueCOP: Number(f.unitValueCOP),
        workPointsCost: Number(f.workPointsCost),
        stock: f.stock.trim() === '' ? null : Number(f.stock),
        active: f.active,
      };
      return f.id
        ? incentivesApi.updateItem(campaignId, f.id, payload)
        : incentivesApi.createItem(campaignId, payload);
    },
    onSuccess: () => {
      toast.success('Ítem guardado');
      setForm(null);
      refresh();
    },
    onError: (e) => toast.error(incentivesErrorMessage(e, 'No pudimos guardar el ítem')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => incentivesApi.deleteItem(campaignId, id),
    onSuccess: (r) => {
      toast.success(r.deactivated ? 'Ítem desactivado (tiene canjes)' : 'Ítem eliminado');
      refresh();
    },
    onError: (e) => toast.error(incentivesErrorMessage(e, 'No pudimos eliminar el ítem')),
  });

  const edit = (i: IncentiveItem) =>
    setForm({
      id: i.id,
      name: i.name,
      description: i.description ?? '',
      category: i.category,
      unitValueCOP: String(i.unitValueCOP),
      workPointsCost: String(i.workPointsCost),
      stock: i.stock === null ? '' : String(i.stock),
      active: i.active,
    });

  const formValid =
    !!form &&
    form.name.trim().length >= 2 &&
    Number(form.unitValueCOP) >= 1 &&
    Number(form.workPointsCost) >= 1;

  return (
    <div className="space-y-3">
      {editable && (
        <Button size="sm" onClick={() => setForm({ ...emptyForm })}>
          <Plus className="h-4 w-4" /> Nuevo ítem
        </Button>
      )}
      {items.isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {(items.data ?? []).map((i) => (
            <Card key={i.id} className={cn('space-y-2 p-4', !i.active && 'opacity-60')}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold">{i.name}</h3>
                <Badge variant={i.active ? 'success' : 'secondary'}>
                  {i.active ? 'Activo' : 'Inactivo'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">{CATEGORY_LABEL[i.category]}</p>
              <p className="text-sm">
                {formatCOP(i.unitValueCOP)} · {i.workPointsCost} pts ·{' '}
                {i.stock === null ? 'ilimitado' : `${i.stock} en stock`}
              </p>
              {editable && (
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => edit(i)}>
                    <Pencil className="h-4 w-4" /> Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Eliminar ${i.name}`}
                    onClick={() => {
                      if (window.confirm(`¿Eliminar "${i.name}"?`)) remove.mutate(i.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </Card>
          ))}
          {(items.data ?? []).length === 0 && (
            <Card className="p-4 text-sm text-muted-foreground">Sin ítems en el catálogo.</Card>
          )}
        </div>
      )}

      <BottomSheet
        open={!!form}
        onClose={() => setForm(null)}
        title={form?.id ? 'Editar ítem' : 'Nuevo ítem'}
      >
        {form && (
          <div className="space-y-3 px-4 pb-4">
            <label className="block text-sm">
              Nombre
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputCls}
              />
            </label>
            <label className="block text-sm">
              Descripción
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className={inputCls}
              />
            </label>
            <label className="block text-sm">
              Categoría
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as IncentiveCategory })
                }
                className={inputCls}
              >
                <option value="OPERATIONAL_SUPPORT">Apoyo operativo</option>
                <option value="PERFORMANCE_BONUS">Bonificación por desempeño</option>
              </select>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="block text-sm">
                Valor (COP)
                <input
                  type="number"
                  min={1}
                  value={form.unitValueCOP}
                  onChange={(e) => setForm({ ...form, unitValueCOP: e.target.value })}
                  className={inputCls}
                />
              </label>
              <label className="block text-sm">
                Costo (pts)
                <input
                  type="number"
                  min={1}
                  value={form.workPointsCost}
                  onChange={(e) => setForm({ ...form, workPointsCost: e.target.value })}
                  className={inputCls}
                />
              </label>
              <label className="block text-sm">
                Stock
                <input
                  type="number"
                  min={0}
                  placeholder="Ilimitado"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className={inputCls}
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="h-4 w-4"
              />
              Visible para los activistas
            </label>
            <Button
              className="w-full"
              disabled={!formValid || save.isPending}
              onClick={() => save.mutate(form)}
            >
              Guardar
            </Button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Canjes
// ---------------------------------------------------------------------------

const STATUS_FILTERS: RedemptionStatus[] = [
  'PENDING',
  'APPROVED',
  'DELIVERED',
  'REJECTED',
  'CANCELLED',
];

type ReviewAction = 'approve' | 'reject' | 'deliver';

const ACTION_LABEL: Record<ReviewAction, string> = {
  approve: 'Aprobar',
  reject: 'Rechazar',
  deliver: 'Marcar entregado',
};

function RedemptionsTab({ campaignId, editable }: { campaignId: string; editable: boolean }) {
  const qc = useQueryClient();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const [status, setStatus] = useState<RedemptionStatus>('PENDING');
  const [action, setAction] = useState<{ r: Redemption; type: ReviewAction } | null>(null);
  const [note, setNote] = useState('');

  const list = useQuery({
    queryKey: ['incentives-redemptions', campaignId, status],
    queryFn: () => incentivesApi.getRedemptions(campaignId, status),
  });

  const review = useMutation({
    mutationFn: () =>
      incentivesApi.review(campaignId, action!.r.id, action!.type, note.trim() || undefined),
    onSuccess: () => {
      toast.success('Canje actualizado');
      setAction(null);
      setNote('');
      qc.invalidateQueries({ queryKey: ['incentives-redemptions', campaignId] });
    },
    onError: (e) => toast.error(incentivesErrorMessage(e, 'No pudimos actualizar el canje')),
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((s) => (
          <Button
            key={s}
            size="sm"
            variant={status === s ? 'default' : 'outline'}
            onClick={() => setStatus(s)}
          >
            {STATUS_LABEL[s]}
          </Button>
        ))}
      </div>

      {list.isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : (list.data ?? []).length === 0 ? (
        <Card className="p-4 text-sm text-muted-foreground">No hay canjes en este estado.</Card>
      ) : (
        <ul className="space-y-2">
          {(list.data ?? []).map((r) => {
            const own = r.user?.id === currentUserId;
            return (
              <li key={r.id} className="rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{r.itemName}</p>
                    <p className="text-sm text-muted-foreground">
                      {r.user?.fullName ?? 'Beneficiario'} · {formatCOP(r.unitValueCOP)} ·{' '}
                      {r.workPointsSpent} pts
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Solicitado {dateFmt(r.requestedAt)}
                    </p>
                    {r.reviewNote && (
                      <p className="text-xs text-muted-foreground">Nota: {r.reviewNote}</p>
                    )}
                  </div>
                  {editable && (
                    <div className="flex gap-2">
                      {own ? (
                        <span className="text-xs text-muted-foreground">Es tu propio canje</span>
                      ) : (
                        <>
                          {r.status === 'PENDING' && (
                            <>
                              <Button size="sm" onClick={() => setAction({ r, type: 'approve' })}>
                                Aprobar
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => setAction({ r, type: 'reject' })}
                              >
                                Rechazar
                              </Button>
                            </>
                          )}
                          {r.status === 'APPROVED' && (
                            <Button size="sm" onClick={() => setAction({ r, type: 'deliver' })}>
                              Entregar
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <BottomSheet
        open={!!action}
        onClose={() => setAction(null)}
        title={action ? `${ACTION_LABEL[action.type]}: ${action.r.itemName}` : undefined}
      >
        {action && (
          <div className="space-y-3 px-4 pb-4">
            <label className="block text-sm">
              Nota {action.type === 'reject' ? '(obligatoria)' : '(opcional)'}
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-lg border border-input bg-background p-3 text-sm"
              />
            </label>
            <Button
              className="w-full"
              variant={action.type === 'reject' ? 'destructive' : 'default'}
              disabled={review.isPending || (action.type === 'reject' && !note.trim())}
              onClick={() => review.mutate()}
            >
              {ACTION_LABEL[action.type]}
            </Button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Exportar
// ---------------------------------------------------------------------------

function ExportTab({ campaignId }: { campaignId: string }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const download = async (kind: 'redemptions' | 'agreements') => {
    setBusy(kind);
    try {
      await incentivesApi.downloadCsv(campaignId, kind, {
        from: from || undefined,
        to: to || undefined,
      });
    } catch (e) {
      toast.error(incentivesErrorMessage(e, 'No pudimos generar el archivo'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card className="space-y-4 p-5">
      <p className="text-sm text-muted-foreground">
        Archivos CSV (UTF-8, separador punto y coma) para el reporte de gastos de campaña.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          Desde
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={inputCls}
          />
        </label>
        <label className="block text-sm">
          Hasta
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={inputCls}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy !== null} onClick={() => download('redemptions')}>
          <Download className="h-4 w-4" /> {busy === 'redemptions' ? 'Generando…' : 'Canjes (CSV)'}
        </Button>
        <Button variant="outline" disabled={busy !== null} onClick={() => download('agreements')}>
          <Download className="h-4 w-4" />{' '}
          {busy === 'agreements' ? 'Generando…' : 'Acuerdos aceptados (CSV)'}
        </Button>
      </div>
    </Card>
  );
}
