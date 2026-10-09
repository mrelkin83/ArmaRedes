import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import {
  CreateElectoralPostDto,
  UpdateElectoralPostDto,
  CreateWitnessDto,
  CreateIncidentDto,
  UpdateIncidentDto,
} from './dto';

@Injectable()
export class ElectoralService {
  constructor(private prisma: PrismaService) {}

  async createPost(createDto: CreateElectoralPostDto) {
    return this.prisma.electoralPost.create({
      data: {
        name: createDto.name,
        address: createDto.address || '',
        territoryId: createDto.territoryId,
        geoLocation:
          createDto.latitude && createDto.longitude
            ? { lat: createDto.latitude, lng: createDto.longitude }
            : {},
        capacity: null,
        metadata: createDto.metadata || null,
      },
      include: { territory: true },
    });
  }

  async findAllPosts(territoryId?: string) {
    return this.prisma.electoralPost.findMany({
      where: territoryId ? { territoryId } : {},
      include: { territory: true, witnesses: true },
      orderBy: { name: 'asc' },
    });
  }

  async findOnePost(id: string) {
    const post = await this.prisma.electoralPost.findUnique({
      where: { id },
      include: { territory: true, witnesses: true, incidents: true },
    });
    if (!post) throw new NotFoundException('Electoral post not found');
    return post;
  }

  async updatePost(id: string, updateDto: UpdateElectoralPostDto) {
    const data: any = {};
    if (updateDto.name) data.name = updateDto.name;
    if (updateDto.address !== undefined) data.address = updateDto.address;
    if (updateDto.territoryId) data.territoryId = updateDto.territoryId;
    if (updateDto.latitude !== undefined || updateDto.longitude !== undefined) {
      data.geoLocation = {
        lat: updateDto.latitude,
        lng: updateDto.longitude,
      };
    }
    if (updateDto.metadata !== undefined) data.metadata = updateDto.metadata;

    return this.prisma.electoralPost.update({
      where: { id },
      data,
      include: { territory: true },
    });
  }

  async removePost(id: string) {
    await this.prisma.electoralPost.delete({ where: { id } });
    return { message: 'Electoral post deleted' };
  }

  async createWitness(createDto: CreateWitnessDto) {
    return this.prisma.electoralWitness.create({
      data: {
        userId: createDto.userId,
        postId: createDto.electoralPostId,
        status: 'ASSIGNED' as any,
        notes: createDto.notes,
      },
      include: { post: true, user: true },
    });
  }

  async findAllWitnesses(postId?: string) {
    return this.prisma.electoralWitness.findMany({
      where: postId ? { postId } : {},
      include: { post: true, user: true },
    });
  }

  async removeWitness(id: string) {
    await this.prisma.electoralWitness.delete({ where: { id } });
    return { message: 'Witness removed' };
  }

  async createIncident(userId: string, createDto: CreateIncidentDto) {
    return this.prisma.incident.create({
      data: {
        postId: createDto.electoralPostId,
        reportedBy: userId,
        type: createDto.type,
        severity: createDto.severity,
        description: createDto.description,
        evidence: createDto.evidence || [],
        status: 'OPEN' as any,
      },
      include: { post: true },
    });
  }

  async findAllIncidents(postId?: string, status?: string) {
    return this.prisma.incident.findMany({
      where: {
        ...(postId && { postId }),
        ...(status && { status: status as any }),
      },
      include: { post: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateIncident(id: string, updateDto: UpdateIncidentDto) {
    const data: any = {};
    if (updateDto.type) data.type = updateDto.type;
    if (updateDto.severity) data.severity = updateDto.severity;
    if (updateDto.description) data.description = updateDto.description;
    if (updateDto.evidence) data.evidence = updateDto.evidence;

    return this.prisma.incident.update({
      where: { id },
      data,
      include: { post: true },
    });
  }

  async updateIncidentStatus(id: string, status: string) {
    return this.prisma.incident.update({
      where: { id },
      data: {
        status: status as any,
        ...(status === 'RESOLVED' && { resolvedAt: new Date() }),
      },
      include: { post: true },
    });
  }
}
