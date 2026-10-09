import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TenantSchemaService } from '@/database/prisma/tenant-schema.service';
import { CreateEventDto, UpdateEventDto, RsvpEventDto } from './dto';
import { ActivitiesService } from '../activities/activities.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationChannel } from '../notifications/dto/create-notification.dto';

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    private prisma: PrismaService,
    private tenantSchema: TenantSchemaService,
    private activitiesService: ActivitiesService,
    private notificationsService: NotificationsService
  ) {}

  async create(campaignId: string, createDto: CreateEventDto, createdBy: string) {
    const schema = await this.getCampaignSchema(campaignId);

    const eventId = this.generateId();
    const geoLocation =
      createDto.latitude !== undefined && createDto.longitude !== undefined
        ? {
            lat: createDto.latitude,
            lng: createDto.longitude,
            ...(createDto.address ? { address: createDto.address } : {}),
          }
        : createDto.address
          ? { address: createDto.address }
          : null;

    // La tabla no tiene columnas address/requiresRsvp/imageUrl: la dirección
    // viaja dentro de geoLocation y la imagen en "image"; requiresRsvp se
    // guarda en metadata.
    const metadata = {
      ...(createDto.metadata ?? {}),
      ...(createDto.requiresRsvp !== undefined ? { requiresRsvp: createDto.requiresRsvp } : {}),
    };

    await this.prisma.$executeRaw(Prisma.sql`
      INSERT INTO ${Prisma.raw(`"${schema}"."events"`)} (
        id, title, description, type, "startDate", "endDate",
        location, "geoLocation", "territoryId",
        "maxAttendees", image, "createdBy", metadata, "createdAt", "updatedAt"
      ) VALUES (
        ${eventId}, ${createDto.title}, ${createDto.description ?? null},
        ${createDto.type}::"EventType", ${new Date(createDto.startDate)},
        ${new Date(createDto.endDate)}, ${createDto.location ?? null},
        ${geoLocation ? JSON.stringify(geoLocation) : null}::jsonb,
        ${createDto.territoryId ?? null}, ${createDto.maxAttendees ?? null},
        ${createDto.imageUrl ?? null}, ${createdBy},
        ${JSON.stringify(metadata)}::jsonb, NOW(), NOW()
      )
    `);

    // Add organizers
    if (createDto.organizerIds?.length) {
      for (const organizerId of createDto.organizerIds) {
        await this.prisma.$executeRaw(Prisma.sql`
          INSERT INTO ${Prisma.raw(`"${schema}"."event_organizers"`)}
            (id, "eventId", "userId", "createdAt")
          VALUES (${this.generateId()}, ${eventId}, ${organizerId}, NOW())
          ON CONFLICT ("eventId", "userId") DO NOTHING
        `);
      }
    }

    return this.findOne(campaignId, eventId);
  }

  async findAll(
    campaignId: string,
    filters?: {
      type?: string;
      territoryId?: string;
      upcoming?: boolean;
      past?: boolean;
      dateFrom?: Date;
      dateTo?: Date;
    }
  ) {
    const schema = await this.getCampaignSchema(campaignId);

    const whereConditions = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.type) {
      whereConditions.push(`type = $${paramIndex++}::"EventType"`);
      params.push(filters.type);
    }

    if (filters?.territoryId) {
      whereConditions.push(`"territoryId" = $${paramIndex++}`);
      params.push(filters.territoryId);
    }

    if (filters?.upcoming) {
      whereConditions.push(`"startDate" >= NOW()`);
    }

    if (filters?.past) {
      whereConditions.push(`"endDate" < NOW()`);
    }

    if (filters?.dateFrom) {
      whereConditions.push(`"startDate" >= $${paramIndex++}`);
      params.push(filters.dateFrom);
    }

    if (filters?.dateTo) {
      whereConditions.push(`"endDate" <= $${paramIndex++}`);
      params.push(filters.dateTo);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const events = await this.prisma.$queryRawUnsafe(
      `
      SELECT
        e.*,
        COUNT(DISTINCT r.id) FILTER (WHERE r.status = 'GOING') as "attendeeCount"
      FROM "${schema}"."events" e
      LEFT JOIN "${schema}"."event_rsvps" r ON e.id = r."eventId"
      ${whereClause}
      GROUP BY e.id
      ORDER BY e."startDate" ASC
    `,
      ...params
    );

    return events;
  }

  async findOne(campaignId: string, id: string) {
    const schema = await this.getCampaignSchema(campaignId);

    const events = (await this.prisma.$queryRawUnsafe(
      `
      SELECT
        e.*,
        COUNT(DISTINCT r.id) FILTER (WHERE r.status = 'GOING') as "attendeeCount",
        COUNT(DISTINCT r.id) FILTER (WHERE r.status = 'MAYBE') as "maybeCount",
        COUNT(DISTINCT r.id) FILTER (WHERE r.status = 'NOT_GOING') as "notGoingCount"
      FROM "${schema}"."events" e
      LEFT JOIN "${schema}"."event_rsvps" r ON e.id = r."eventId"
      WHERE e.id = $1
      GROUP BY e.id
    `,
      id
    )) as any[];

    if (!events || events.length === 0) {
      throw new NotFoundException('Event not found');
    }

    return events[0];
  }

  async update(campaignId: string, id: string, updateDto: UpdateEventDto) {
    const schema = await this.getCampaignSchema(campaignId);

    const updates = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (updateDto.title !== undefined) {
      updates.push(`title = $${paramIndex++}`);
      params.push(updateDto.title);
    }

    if (updateDto.description !== undefined) {
      updates.push(`description = $${paramIndex++}`);
      params.push(updateDto.description);
    }

    if (updateDto.type !== undefined) {
      // Los parámetros llegan como text; las columnas enum requieren cast.
      updates.push(`type = $${paramIndex++}::"EventType"`);
      params.push(updateDto.type);
    }

    if (updateDto.startDate !== undefined) {
      updates.push(`"startDate" = $${paramIndex++}`);
      params.push(updateDto.startDate);
    }

    if (updateDto.endDate !== undefined) {
      updates.push(`"endDate" = $${paramIndex++}`);
      params.push(updateDto.endDate);
    }

    if (updateDto.location !== undefined) {
      updates.push(`location = $${paramIndex++}`);
      params.push(updateDto.location);
    }

    if (
      updateDto.address !== undefined ||
      updateDto.latitude !== undefined ||
      updateDto.longitude !== undefined
    ) {
      const geoLocation: Record<string, any> = {};
      if (updateDto.latitude !== undefined) geoLocation.lat = updateDto.latitude;
      if (updateDto.longitude !== undefined) geoLocation.lng = updateDto.longitude;
      if (updateDto.address !== undefined) geoLocation.address = updateDto.address;

      updates.push(`"geoLocation" = $${paramIndex++}::jsonb`);
      params.push(Object.keys(geoLocation).length ? JSON.stringify(geoLocation) : null);
    }

    if (updateDto.maxAttendees !== undefined) {
      updates.push(`"maxAttendees" = $${paramIndex++}`);
      params.push(updateDto.maxAttendees);
    }

    if (updateDto.imageUrl !== undefined) {
      updates.push(`image = $${paramIndex++}`);
      params.push(updateDto.imageUrl);
    }

    if (updates.length === 0) {
      return this.findOne(campaignId, id);
    }

    updates.push(`"updatedAt" = NOW()`);
    params.push(id);

    await this.prisma.$executeRawUnsafe(
      `
      UPDATE "${schema}"."events"
      SET ${updates.join(', ')}
      WHERE id = $${paramIndex}
    `,
      ...params
    );

    return this.findOne(campaignId, id);
  }

  async remove(campaignId: string, id: string) {
    const schema = await this.getCampaignSchema(campaignId);

    await this.prisma.$executeRawUnsafe(
      `
      DELETE FROM "${schema}"."events" WHERE id = $1
    `,
      id
    );

    return { message: 'Event deleted successfully' };
  }

  async rsvp(campaignId: string, eventId: string, userId: string, rsvpDto: RsvpEventDto) {
    const schema = await this.getCampaignSchema(campaignId);

    // Get event details
    const event = await this.findOne(campaignId, eventId);

    // Check if RSVP exists
    const existing = (await this.prisma.$queryRawUnsafe(
      `
      SELECT id, status FROM "${schema}"."event_rsvps"
      WHERE "eventId" = $1 AND "userId" = $2
    `,
      eventId,
      userId
    )) as any[];

    const previousStatus = existing && existing.length > 0 ? existing[0].status : null;
    const isNewRsvp = !previousStatus;
    const statusChanged = previousStatus && previousStatus !== rsvpDto.status;

    if (existing && existing.length > 0) {
      // Update existing RSVP
      await this.prisma.$executeRawUnsafe(
        `
        UPDATE "${schema}"."event_rsvps"
        SET status = $1::"RsvpStatus", notes = $2, "updatedAt" = NOW()
        WHERE "eventId" = $3 AND "userId" = $4
      `,
        rsvpDto.status,
        rsvpDto.notes || null,
        eventId,
        userId
      );
    } else {
      // Create new RSVP
      await this.prisma.$executeRawUnsafe(
        `
        INSERT INTO "${schema}"."event_rsvps" (id, "eventId", "userId", status, notes, "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4::"RsvpStatus", $5, NOW(), NOW())
      `,
        this.generateId(),
        eventId,
        userId,
        rsvpDto.status,
        rsvpDto.notes || null
      );
    }

    // Create activity if user confirmed attendance (GOING)
    if (rsvpDto.status === 'GOING' && (isNewRsvp || statusChanged)) {
      try {
        // Find "EVENT_ATTENDANCE" activity type
        const activityType = await this.prisma.activityType.findFirst({
          where: {
            code: 'EVENT_ATTENDANCE',
            isActive: true,
          },
        });

        if (activityType) {
          await this.activitiesService.create(userId, {
            activityTypeId: activityType.id,
            title: `Asistencia confirmada: ${event.title}`,
            description: `Confirmó asistencia al evento "${event.title}" programado para ${new Date(event.startDate).toLocaleDateString()}`,
            evidence: null,
            location: event.location || null,
            metadata: {
              eventId,
              eventTitle: event.title,
              eventType: event.type,
              autoGenerated: true,
            },
          });

          this.logger.log(`Activity created for user ${userId} confirming event ${eventId}`);
        }
      } catch (error: any) {
        this.logger.error(
          `Failed to create activity for event RSVP: ${error?.message || 'Unknown error'}`
        );
        // Don't fail the RSVP if activity creation fails
      }
    }

    // Send notification to event organizer
    try {
      if (isNewRsvp || statusChanged) {
        const statusLabels = {
          GOING: 'confirmó asistencia',
          MAYBE: 'marcó tal vez',
          NOT_GOING: 'no asistirá',
        };

        await this.notificationsService.create(campaignId, {
          userId: event.createdBy,
          type: 'EVENT_RSVP' as any,
          title: `Nueva respuesta al evento: ${event.title}`,
          message: `Un usuario ${statusLabels[rsvpDto.status]} al evento "${event.title}"`,
          channels: [NotificationChannel.IN_APP],
          data: {
            eventId,
            userId,
            status: rsvpDto.status,
          },
        });
      }
    } catch (error: any) {
      this.logger.error(
        `Failed to send notification for event RSVP: ${error?.message || 'Unknown error'}`
      );
    }

    return { message: 'RSVP updated successfully' };
  }

  async getAttendees(campaignId: string, eventId: string, status?: string) {
    const schema = await this.getCampaignSchema(campaignId);

    const whereClause = status ? `AND r.status = $2::"RsvpStatus"` : '';

    const attendees = await this.prisma.$queryRawUnsafe(
      `
      SELECT
        r.*,
        u."fullName", u.email, u.phone
      FROM "${schema}"."event_rsvps" r
      INNER JOIN "${schema}"."users" u ON r."userId" = u.id
      WHERE r."eventId" = $1 ${whereClause}
      ORDER BY r."createdAt" DESC
    `,
      ...(status ? [eventId, status] : [eventId])
    );

    return attendees;
  }

  async getMyEvents(campaignId: string, userId: string, upcoming: boolean = true) {
    const schema = await this.getCampaignSchema(campaignId);

    const dateCondition = upcoming ? `AND e."startDate" >= NOW()` : `AND e."endDate" < NOW()`;

    const events = await this.prisma.$queryRawUnsafe(
      `
      SELECT DISTINCT
        e.*,
        r.status as "myRsvpStatus",
        COUNT(DISTINCT r2.id) FILTER (WHERE r2.status = 'GOING') as "attendeeCount"
      FROM "${schema}"."events" e
      LEFT JOIN "${schema}"."event_rsvps" r ON e.id = r."eventId" AND r."userId" = $1
      LEFT JOIN "${schema}"."event_rsvps" r2 ON e.id = r2."eventId"
      WHERE (
        r."userId" = $1
        OR e."createdBy" = $1
        OR EXISTS (
          SELECT 1 FROM "${schema}"."event_organizers" eo
          WHERE eo."eventId" = e.id AND eo."userId" = $1
        )
      ) ${dateCondition}
      GROUP BY e.id, r.status
      ORDER BY e."startDate" ASC
    `,
      userId
    );

    return events;
  }

  private async getCampaignSchema(campaignId: string): Promise<string> {
    return this.tenantSchema.getSchemaName(campaignId);
  }

  private generateId(): string {
    return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
