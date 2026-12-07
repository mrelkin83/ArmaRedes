'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertCircle, ArrowUp, RefreshCw, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/authStore';
import { acquireNotificationsSocket, releaseNotificationsSocket } from '@/lib/socket';
import {
  FeedScope,
  feedKey,
  useDeleteFeedItem,
  useFeed,
  useToggleReaction,
} from '@/hooks/useSocial';
import { FeedCard } from '@/components/social/FeedCard';
import { AnnouncementComposer } from '@/components/social/AnnouncementComposer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const ADMIN_ROLES = ['CAMPAIGN_ADMIN', 'COMANDO_CENTRAL'];

const TABS: Array<{ scope: FeedScope; label: string }> = [
  { scope: 'network', label: 'Mi red' },
  { scope: 'campaign', label: 'Toda la campaña' },
];

function FeedSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Cargando">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-28 w-full rounded-xl" />
      ))}
    </div>
  );
}

export default function ComunidadPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const reduce = useReducedMotion();
  const [scope, setScope] = useState<FeedScope>('network');
  const [fresh, setFresh] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const feed = useFeed(scope);
  const toggle = useToggleReaction(scope);
  const remove = useDeleteFeedItem();
  const isAdmin = !!user?.role && ADMIN_ROLES.includes(user.role);

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = feed;

  // Scroll infinito
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) fetchNextPage();
      },
      { rootMargin: '300px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, feed.data]);

  // Novedades y reacciones en tiempo real por el socket compartido
  useEffect(() => {
    const socket = acquireNotificationsSocket();
    if (!socket) return;
    const onNew = () => setFresh((n) => n + 1);
    const onReaction = (d: { byName?: string }) => {
      toast(`A ${d.byName ?? 'alguien'} le gustó tu logro 👏`);
    };
    socket.on('feed:new', onNew);
    socket.on('feed:reaction', onReaction);
    return () => {
      socket.off('feed:new', onNew);
      socket.off('feed:reaction', onReaction);
      releaseNotificationsSocket();
    };
  }, []);

  // Al cambiar de pestaña las novedades pendientes ya no aplican
  useEffect(() => setFresh(0), [scope]);

  const showNew = useCallback(async () => {
    setFresh(0);
    topRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    await queryClient.resetQueries({ queryKey: feedKey(user?.campaignId, scope) });
  }, [queryClient, reduce, scope, user?.campaignId]);

  const handleReact = useCallback(
    (feedItemId: string, type: Parameters<typeof toggle.mutate>[0]['type']) =>
      toggle.mutate(
        { feedItemId, type },
        { onError: () => toast.error('No pudimos registrar tu reacción') }
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [toggle.mutate]
  );

  const handleDelete = useCallback(
    (feedItemId: string) => {
      if (!window.confirm('¿Eliminar esta publicación?')) return;
      remove.mutate(feedItemId, {
        onSuccess: () => toast.success('Publicación eliminada'),
        onError: () => toast.error('No pudimos eliminarla'),
      });
    },
    [remove]
  );

  const items = feed.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div ref={topRef} className="scroll-mt-4">
        <h1 className="text-2xl font-bold sm:text-3xl">Comunidad</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Celebra los logros de tu red y de toda la campaña.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Alcance del feed"
        className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
      >
        {TABS.map((tab) => (
          <button
            key={tab.scope}
            role="tab"
            type="button"
            aria-selected={scope === tab.scope}
            onClick={() => setScope(tab.scope)}
            className={cn(
              'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              scope === tab.scope
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isAdmin && <AnnouncementComposer />}

      <AnimatePresence>
        {fresh > 0 && (
          <motion.div
            initial={reduce ? false : { y: -16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center"
          >
            <button
              type="button"
              onClick={showNew}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg"
            >
              <ArrowUp className="h-4 w-4" />
              {fresh} {fresh === 1 ? 'novedad' : 'novedades'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {feed.isLoading ? (
        <FeedSkeleton />
      ) : feed.isError ? (
        <Card className="flex flex-col items-center gap-3 p-8 text-center">
          <AlertCircle className="h-10 w-10 text-muted-foreground" />
          <p className="font-semibold">No pudimos cargar la comunidad</p>
          <Button variant="outline" onClick={() => feed.refetch()}>
            <RefreshCw className="h-4 w-4" />
            Reintentar
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-10 text-center">
          <Users className="h-10 w-10 text-muted-foreground" />
          <p className="font-semibold">Aún no hay novedades por aquí</p>
          <p className="text-sm text-muted-foreground">
            Registra una acción de campo y sé el primero en aparecer. 🚀
          </p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id}>
              <FeedCard
                item={item}
                canDelete={isAdmin || (item.type === 'ANNOUNCEMENT' && item.actor.id === user?.id)}
                onReact={handleReact}
                onDelete={handleDelete}
              />
            </li>
          ))}
        </ul>
      )}

      <div ref={sentinelRef} className="h-px" aria-hidden="true" />
      {isFetchingNextPage && <Skeleton className="h-24 w-full rounded-xl" />}
      {!hasNextPage && items.length > 0 && (
        <p className="py-4 text-center text-xs text-muted-foreground">Llegaste al final 🎉</p>
      )}
    </div>
  );
}
