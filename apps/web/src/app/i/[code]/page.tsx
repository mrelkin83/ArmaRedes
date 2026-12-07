'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, UserPlus } from 'lucide-react';
import { shareApi } from '@/lib/api-share';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const DOCUMENT_TYPES = [
  { value: 'CC', label: 'Cédula de ciudadanía' },
  { value: 'CE', label: 'Cédula de extranjería' },
  { value: 'TI', label: 'Tarjeta de identidad' },
  { value: 'PPT', label: 'Permiso por protección temporal' },
  { value: 'PEP', label: 'Permiso especial de permanencia' },
  { value: 'PA', label: 'Pasaporte' },
];

const schema = z.object({
  fullName: z.string().trim().min(3, 'Escribe tu nombre completo').max(100, 'Nombre demasiado largo'),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?57)?\s?3\d{9}$/, 'Escribe un celular colombiano de 10 dígitos (ej. 3001234567)'),
  documentType: z.string().min(1),
  documentNumber: z
    .string()
    .trim()
    .regex(/^[0-9A-Za-z]{5,20}$/, 'Entre 5 y 20 caracteres, solo letras y números'),
  email: z
    .string()
    .trim()
    .max(120)
    .refine((v) => v === '' || z.string().email().safeParse(v).success, 'Correo no válido')
    .optional(),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(72, 'Máximo 72 caracteres'),
  acceptsDataPolicy: z.boolean().refine((v) => v === true, {
    message: 'Debes autorizar el tratamiento de tus datos para continuar',
  }),
});

type FormValues = z.infer<typeof schema>;

const inputClass =
  'block w-full rounded-lg border border-input bg-background px-3 py-3 text-base shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function errorMessage(error: any): string {
  const msg = error?.response?.data?.message;
  if (Array.isArray(msg)) return msg[0] ?? 'Revisa los datos del formulario';
  if (typeof msg === 'string') return msg;
  if (error?.response?.status === 429) return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
  return 'No pudimos completar tu registro. Inténtalo de nuevo.';
}

export default function InvitationPage() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const { setUser, setTokens } = useAuthStore();
  const [submitting, setSubmitting] = useState(false);

  const info = useQuery({
    queryKey: ['referral-info', code],
    queryFn: () => shareApi.getReferralInfo(code),
    retry: false,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { documentType: 'CC', acceptsDataPolicy: false },
  });

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      const result = await shareApi.registerWithReferral(code, {
        fullName: values.fullName,
        phone: values.phone.replace(/\s/g, ''),
        documentType: values.documentType,
        documentNumber: values.documentNumber,
        email: values.email ? values.email : undefined,
        password: values.password,
        acceptsDataPolicy: true,
      });

      if (result.accessToken && result.refreshToken && result.user) {
        setTokens(result.accessToken, result.refreshToken);
        setUser(result.user);
        document.cookie = `accessToken=${result.accessToken}; path=/; max-age=${7 * 24 * 60 * 60}`;
        toast.success(`¡Bienvenido a la red, ${values.fullName.split(' ')[0]}!`);
        router.push('/dashboard');
      } else {
        toast.success('Registro exitoso. Inicia sesión para continuar.');
        router.push('/login');
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (info.isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" aria-label="Cargando" />
      </main>
    );
  }

  if (info.isError || !info.data) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <Card className="max-w-sm space-y-3 p-6 text-center">
          <h1 className="text-xl font-bold">Invitación no válida</h1>
          <p className="text-sm text-muted-foreground">
            Este enlace no existe o ya no está activo. Pídele a quien te invitó que te comparta uno nuevo.
          </p>
          <Link href="/login" className="text-sm font-medium text-primary underline">
            Ir a iniciar sesión
          </Link>
        </Card>
      </main>
    );
  }

  const { inviterFirstName, campaignName } = info.data;

  return (
    <main className="mx-auto min-h-screen max-w-md px-4 py-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <UserPlus className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-extrabold">
          {inviterFirstName} te invita a unirte a {campaignName}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Crea tu cuenta en un minuto y empieza a sumar a la red.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Field id="fullName" label="Nombre completo" error={errors.fullName?.message}>
          <input id="fullName" autoComplete="name" className={inputClass} {...register('fullName')} />
        </Field>

        <Field id="phone" label="Celular" error={errors.phone?.message} hint="Ej. 3001234567">
          <input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className={inputClass}
            {...register('phone')}
          />
        </Field>

        <div className="grid grid-cols-5 gap-3">
          <div className="col-span-2">
            <Field id="documentType" label="Tipo de documento">
              <select id="documentType" className={inputClass} {...register('documentType')}>
                {DOCUMENT_TYPES.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.value}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="col-span-3">
            <Field id="documentNumber" label="Número" error={errors.documentNumber?.message}>
              <input
                id="documentNumber"
                inputMode="numeric"
                autoComplete="off"
                className={inputClass}
                {...register('documentNumber')}
              />
            </Field>
          </div>
        </div>

        <Field id="email" label="Correo (opcional)" error={errors.email?.message}>
          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            className={inputClass}
            {...register('email')}
          />
        </Field>

        <Field
          id="password"
          label="Contraseña"
          error={errors.password?.message}
          hint="Mínimo 8 caracteres"
        >
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            className={inputClass}
            {...register('password')}
          />
        </Field>

        <div>
          <label className="flex items-start gap-3 rounded-lg border bg-card p-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 shrink-0 rounded border-input"
              {...register('acceptsDataPolicy')}
            />
            <span>
              Autorizo el tratamiento de mis datos personales para fines de organización y comunicación
              de la campaña, conforme a la{' '}
              <Link href="/privacidad" target="_blank" className="font-medium text-primary underline">
                política de tratamiento de datos
              </Link>{' '}
              (Ley 1581 de 2012).
            </span>
          </label>
          {errors.acceptsDataPolicy && (
            <p role="alert" className="mt-1 text-sm text-red-600">
              {errors.acceptsDataPolicy.message}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {submitting ? 'Creando tu cuenta…' : 'Unirme a la red'}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="font-medium text-primary underline">
            Inicia sesión
          </Link>
        </p>
      </form>
    </main>
  );
}
