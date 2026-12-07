'use client';

import { useState } from 'react';
import { Megaphone } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useCreateAnnouncement } from '@/hooks/useSocial';

const MAX = 500;

export function AnnouncementComposer() {
  const [text, setText] = useState('');
  const [pin, setPin] = useState(true);
  const create = useCreateAnnouncement();

  const submit = () => {
    const value = text.trim();
    if (!value) return;
    create.mutate(
      { text: value, pinHours: pin ? 24 : 0 },
      {
        onSuccess: () => {
          setText('');
          toast.success('Anuncio publicado');
        },
        onError: () => toast.error('No pudimos publicar el anuncio'),
      }
    );
  };

  return (
    <Card className="space-y-3 p-4">
      <label htmlFor="announcement-text" className="flex items-center gap-2 text-sm font-semibold">
        <Megaphone className="h-4 w-4 text-primary" />
        Anuncio del Comando
      </label>
      <textarea
        id="announcement-text"
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, MAX))}
        rows={3}
        placeholder="Comparte una noticia o instrucción con toda la campaña…"
        className="w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={pin}
            onChange={(e) => setPin(e.target.checked)}
            className="h-4 w-4 rounded border-input"
          />
          Fijar arriba por 24 h
        </label>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground tabular-nums">
            {text.length}/{MAX}
          </span>
          <Button size="sm" onClick={submit} disabled={!text.trim() || create.isPending}>
            Publicar
          </Button>
        </div>
      </div>
    </Card>
  );
}
