import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { FeedItemType, Prisma, ReactionType } from '@prisma/client';
import { PrismaService } from '../../database/prisma/prisma.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';

export type FeedScope = 'network' | 'campaign';

export const FEED_ADMIN_ROLES = ['CAMPAIGN_ADMIN', 'COMANDO_CENTRAL', 'SUPER_ADMIN'];
const MAX_PINNED = 5;

export type ReactionCounts = Record<ReactionType, number>;

export interface FeedItemView {
  id: string;
  type: FeedItemType;
  payload: Prisma.JsonValue;
  createdAt: Date;
  pinned: boolean;
  actor: { id: string; fullName: string; rankName: string | null; rankColor: string | null };
  reactions: ReactionCounts;
  myReactions: ReactionType[];
}

const emptyCounts = (): ReactionCounts => ({ CLAP: 0, FIRE: 0, STRONG: 0, HEART: 0 });

@Injectable()
export class FeedService {
  private readonly logger = new Logger(FeedService.name);

  constructor(
    private prisma: PrismaService,
    private gateway: NotificationsGateway
  ) {}

  /**
   * Publica un hito en el feed. Nunca lanza: un fallo aquí no debe romper la
   * progresión del usuario.
   */
  async publish(
    campaignId: string | null | undefined,
    actorId: string,
    type: FeedItemType,
    payload: Prisma.InputJsonObject,
    pinnedUntil?: Date | null
  ): Promise<{ id: string } | null> {
    if (!campaignId) return null;
    try {
      return await this.createItem(campaignId, actorId, type, payload, pinnedUntil);
    } catch (error: any) {
      this.logger.error(`No se pudo publicar ${type} en el feed: ${error?.message}`);
      return null;
    }
  }

  private async createItem(
    campaignId: string,
    actorId: string,
    type: FeedItemType,
    payload: Prisma.InputJsonObject,
    pinnedUntil?: Date | null
  ): Promise<{ id: string }> {
    const item = await this.prisma.feedItem.create({
      data: { campaignId, actorId, type, payload, pinnedUntil: pinnedUntil ?? null },
      select: { id: true },
    });
    this.gateway.emitToCampaign(campaignId, 'feed:new', { id: item.id });
    return item;
  }

  async list(
    userId: string,
    campaignId: string,
    scope: FeedScope,
    cursor?: string,
    limit = 20
  ): Promise<{ items: FeedItemView[]; nextCursor: string | null }> {
    const take = Math.min(Math.max(Math.trunc(limit) || 20, 1), 50);
    const now = new Date();

    const scopeFilter: Prisma.FeedItemWhereInput =
      scope === 'network'
        ? {
            OR: [
              { actorId: userId },
              { type: 'ANNOUNCEMENT' },
              { actor: { descendantClosures: { some: { ancestorId: userId } } } },
              { actor: { ancestorClosures: { some: { descendantId: userId } } } },
            ],
          }
        : {};
    const notPinned: Prisma.FeedItemWhereInput = {
      OR: [{ pinnedUntil: null }, { pinnedUntil: { lte: now } }],
    };

    const include = {
      actor: {
        select: {
          id: true,
          fullName: true,
          currentRank: { select: { name: true, color: true } },
        },
      },
    } satisfies Prisma.FeedItemInclude;

    // Los anuncios fijados solo van en la primera página; las demás los excluyen.
    let pinned: Array<Prisma.FeedItemGetPayload<{ include: typeof include }>> = [];
    const cursorFilter: Prisma.FeedItemWhereInput[] = [];

    if (!cursor) {
      pinned = await this.prisma.feedItem.findMany({
        where: { AND: [{ campaignId }, scopeFilter, { pinnedUntil: { gt: now } }] },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: MAX_PINNED,
        include,
      });
    } else {
      const ref = await this.prisma.feedItem.findUnique({
        where: { id: cursor },
        select: { createdAt: true, id: true },
      });
      if (!ref) return { items: [], nextCursor: null };
      cursorFilter.push({
        OR: [
          { createdAt: { lt: ref.createdAt } },
          { createdAt: ref.createdAt, id: { lt: ref.id } },
        ],
      });
    }

    const rows = await this.prisma.feedItem.findMany({
      where: { AND: [{ campaignId }, scopeFilter, notPinned, ...cursorFilter] },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: take + 1,
      include,
    });

    const hasMore = rows.length > take;
    const page = hasMore ? rows.slice(0, take) : rows;
    const nextCursor = hasMore ? page[page.length - 1].id : null;

    const all = [...pinned, ...page];
    const ids = all.map((r) => r.id);
    const [grouped, mine] = ids.length
      ? await Promise.all([
          this.prisma.feedReaction.groupBy({
            by: ['feedItemId', 'type'],
            where: { feedItemId: { in: ids } },
            _count: { _all: true },
          }),
          this.prisma.feedReaction.findMany({
            where: { feedItemId: { in: ids }, userId },
            select: { feedItemId: true, type: true },
          }),
        ])
      : [[], []];

    const countsByItem = new Map<string, ReactionCounts>();
    for (const g of grouped) {
      const counts = countsByItem.get(g.feedItemId) ?? emptyCounts();
      counts[g.type] = g._count._all;
      countsByItem.set(g.feedItemId, counts);
    }
    const mineByItem = new Map<string, ReactionType[]>();
    for (const m of mine) {
      const list = mineByItem.get(m.feedItemId) ?? [];
      list.push(m.type);
      mineByItem.set(m.feedItemId, list);
    }

    const items: FeedItemView[] = all.map((r) => ({
      id: r.id,
      type: r.type,
      payload: r.payload,
      createdAt: r.createdAt,
      pinned: !!r.pinnedUntil && r.pinnedUntil > now,
      actor: {
        id: r.actor.id,
        fullName: r.actor.fullName,
        rankName: r.actor.currentRank?.name ?? null,
        rankColor: r.actor.currentRank?.color ?? null,
      },
      reactions: countsByItem.get(r.id) ?? emptyCounts(),
      myReactions: mineByItem.get(r.id) ?? [],
    }));

    return { items, nextCursor };
  }

  /** Alterna la reacción del usuario: si existe la borra, si no la crea. */
  async toggleReaction(
    userId: string,
    campaignId: string,
    feedItemId: string,
    type: ReactionType
  ): Promise<{ reactions: ReactionCounts; myReactions: ReactionType[] }> {
    const item = await this.prisma.feedItem.findUnique({
      where: { id: feedItemId },
      select: { id: true, actorId: true, campaignId: true },
    });
    if (!item || item.campaignId !== campaignId) {
      throw new NotFoundException('Publicación no encontrada');
    }

    const key = { feedItemId_userId_type: { feedItemId, userId, type } };
    const existing = await this.prisma.feedReaction.findUnique({ where: key });
    let created = false;
    if (existing) {
      await this.prisma.feedReaction.deleteMany({ where: { feedItemId, userId, type } });
    } else {
      try {
        await this.prisma.feedReaction.create({ data: { feedItemId, userId, type } });
        created = true;
      } catch (error: any) {
        // Doble toque simultáneo: la reacción ya existe, se deja como está.
        if (error?.code !== 'P2002') throw error;
      }
    }

    if (created && item.actorId !== userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { fullName: true },
      });
      this.gateway.emitToUser(item.actorId, 'feed:reaction', {
        feedItemId,
        type,
        byName: user?.fullName ?? 'Alguien',
      });
    }

    const [grouped, mine] = await Promise.all([
      this.prisma.feedReaction.groupBy({
        by: ['type'],
        where: { feedItemId },
        _count: { _all: true },
      }),
      this.prisma.feedReaction.findMany({ where: { feedItemId, userId }, select: { type: true } }),
    ]);
    const reactions = emptyCounts();
    for (const g of grouped) reactions[g.type] = g._count._all;
    return { reactions, myReactions: mine.map((m) => m.type) };
  }

  async createAnnouncement(
    userId: string,
    campaignId: string,
    text: string,
    pinHours = 0
  ): Promise<{ id: string }> {
    const pinnedUntil = pinHours > 0 ? new Date(Date.now() + pinHours * 3_600_000) : null;
    return this.createItem(campaignId, userId, 'ANNOUNCEMENT', { text: text.trim() }, pinnedUntil);
  }

  async remove(userId: string, role: string, campaignId: string, id: string): Promise<void> {
    const item = await this.prisma.feedItem.findUnique({
      where: { id },
      select: { id: true, actorId: true, type: true, campaignId: true },
    });
    if (!item || item.campaignId !== campaignId) {
      throw new NotFoundException('Publicación no encontrada');
    }
    const isAdmin = FEED_ADMIN_ROLES.includes(role);
    const isOwnAnnouncement = item.type === 'ANNOUNCEMENT' && item.actorId === userId;
    if (!isAdmin && !isOwnAnnouncement) {
      throw new ForbiddenException('No puedes eliminar esta publicación');
    }
    await this.prisma.feedItem.delete({ where: { id } });
  }
}
