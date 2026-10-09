import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma, WitnessStatus } from '@prisma/client';
import { PrismaService } from '@/database/prisma/prisma.service';
import {
  CreateVotingCenterDto,
  UpdateVotingCenterDto,
  VotingCenterFiltersDto,
  CreateElectoralPostV2Dto,
  UpdateElectoralPostV2Dto,
  CreateWitnessV2Dto,
  UpdateWitnessV2Dto,
  WitnessFiltersDto,
  WitnessCheckInV2Dto,
  WitnessCheckOutV2Dto,
  CreateElectoralResultV2Dto,
  UpdateElectoralResultV2Dto,
  ElectoralResultFiltersDto,
} from './dto/voting-center.dto';

/**
 * Centros de votación, mesas, testigos y resultados.
 *
 * Estas operaciones ya se consumían desde el frontend (`/electoral/voting-centers`,
 * `/electoral/witnesses/:id`, `/electoral/results`, ...) pero no existían en el
 * backend: todas devolvían 404.
 */
@Injectable()
export class VotingCentersService {
  constructor(private prisma: PrismaService) {}

  private readonly witnessInclude = {
    user: {
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
      },
    },
    votingCenter: true,
    post: true,
  } satisfies Prisma.ElectoralWitnessInclude;

  // ==========================================================================
  // Centros de votación
  // ==========================================================================

  async createCenter(dto: CreateVotingCenterDto) {
    const existing = await this.prisma.votingCenter.findUnique({
      where: { code: dto.code },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        `Ya existe un centro de votación con el código ${dto.code}`,
      );
    }

    return this.prisma.votingCenter.create({
      data: {
        name: dto.name,
        code: dto.code,
        type: dto.type,
        address: dto.address,
        latitude: dto.latitude ?? null,
        longitude: dto.longitude ?? null,
        municipality: dto.municipality,
        department: dto.department,
        territoryId: dto.territoryId ?? null,
        totalPosts: dto.totalPosts ?? 0,
        totalVoters: dto.totalVoters ?? 0,
        metadata: (dto.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      },
      include: { territory: true },
    });
  }

  async findAllCenters(filters: VotingCenterFiltersDto = {}) {
    return this.prisma.votingCenter.findMany({
      where: {
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.municipality ? { municipality: filters.municipality } : {}),
        ...(filters.department ? { department: filters.department } : {}),
        ...(filters.territoryId ? { territoryId: filters.territoryId } : {}),
      },
      include: {
        territory: { select: { id: true, name: true, type: true } },
        _count: { select: { posts: true, witnesses: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOneCenter(id: string) {
    const center = await this.prisma.votingCenter.findUnique({
      where: { id },
      include: {
        territory: { select: { id: true, name: true, type: true } },
        _count: { select: { posts: true, witnesses: true } },
      },
    });

    if (!center) {
      throw new NotFoundException('Centro de votación no encontrado');
    }

    return center;
  }

  async updateCenter(id: string, dto: UpdateVotingCenterDto) {
    await this.findOneCenter(id);

    if (dto.code) {
      const duplicate = await this.prisma.votingCenter.findUnique({
        where: { code: dto.code },
        select: { id: true },
      });

      if (duplicate && duplicate.id !== id) {
        throw new ConflictException(
          `Ya existe un centro de votación con el código ${dto.code}`,
        );
      }
    }

    return this.prisma.votingCenter.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.code !== undefined ? { code: dto.code } : {}),
        ...(dto.type !== undefined ? { type: dto.type } : {}),
        ...(dto.address !== undefined ? { address: dto.address } : {}),
        ...(dto.latitude !== undefined ? { latitude: dto.latitude } : {}),
        ...(dto.longitude !== undefined ? { longitude: dto.longitude } : {}),
        ...(dto.municipality !== undefined ? { municipality: dto.municipality } : {}),
        ...(dto.department !== undefined ? { department: dto.department } : {}),
        ...(dto.territoryId !== undefined ? { territoryId: dto.territoryId } : {}),
        ...(dto.totalPosts !== undefined ? { totalPosts: dto.totalPosts } : {}),
        ...(dto.totalVoters !== undefined ? { totalVoters: dto.totalVoters } : {}),
        ...(dto.metadata !== undefined
          ? { metadata: dto.metadata as Prisma.InputJsonValue }
          : {}),
      },
      include: { territory: true },
    });
  }

  async removeCenter(id: string) {
    await this.findOneCenter(id);

    await this.prisma.votingCenter.delete({ where: { id } });

    return { message: 'Centro de votación eliminado' };
  }

  async findCenterPosts(votingCenterId: string) {
    await this.findOneCenter(votingCenterId);

    return this.prisma.electoralPost.findMany({
      where: { votingCenterId },
      include: {
        _count: { select: { witnesses: true, results: true } },
      },
      orderBy: { postNumber: 'asc' },
    });
  }

  async findCenterWitnesses(votingCenterId: string) {
    await this.findOneCenter(votingCenterId);

    return this.prisma.electoralWitness.findMany({
      where: { votingCenterId },
      include: this.witnessInclude,
      orderBy: { assignedAt: 'desc' },
    });
  }

  // ==========================================================================
  // Mesas (electoral posts)
  // ==========================================================================

  async createPost(dto: CreateElectoralPostV2Dto) {
    const center = await this.findOneCenter(dto.votingCenterId);

    const duplicate = await this.prisma.electoralPost.findFirst({
      where: { votingCenterId: dto.votingCenterId, postNumber: dto.postNumber },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException(
        `La mesa ${dto.postNumber} ya existe en este centro de votación`,
      );
    }

    const post = await this.prisma.electoralPost.create({
      data: {
        votingCenterId: dto.votingCenterId,
        postNumber: dto.postNumber,
        totalVoters: dto.totalVoters ?? 0,
        metadata: (dto.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
        // Campos heredados del modelo original
        name: `Mesa ${dto.postNumber}`,
        address: center.address,
        territoryId: center.territoryId,
      },
      include: { votingCenter: true },
    });

    await this.syncCenterPostCount(dto.votingCenterId);

    return post;
  }

  async updatePost(id: string, dto: UpdateElectoralPostV2Dto) {
    const post = await this.prisma.electoralPost.findUnique({ where: { id } });

    if (!post) {
      throw new NotFoundException('Mesa no encontrada');
    }

    const updated = await this.prisma.electoralPost.update({
      where: { id },
      data: {
        ...(dto.votingCenterId !== undefined
          ? { votingCenterId: dto.votingCenterId }
          : {}),
        ...(dto.postNumber !== undefined
          ? { postNumber: dto.postNumber, name: `Mesa ${dto.postNumber}` }
          : {}),
        ...(dto.totalVoters !== undefined ? { totalVoters: dto.totalVoters } : {}),
        ...(dto.metadata !== undefined
          ? { metadata: dto.metadata as Prisma.InputJsonValue }
          : {}),
      },
      include: { votingCenter: true },
    });

    for (const centerId of new Set(
      [post.votingCenterId, updated.votingCenterId].filter(Boolean) as string[],
    )) {
      await this.syncCenterPostCount(centerId);
    }

    return updated;
  }

  async findAllPosts(votingCenterId?: string) {
    return this.prisma.electoralPost.findMany({
      where: votingCenterId ? { votingCenterId } : undefined,
      include: {
        votingCenter: true,
        _count: { select: { witnesses: true, results: true } },
      },
      orderBy: [{ votingCenterId: 'asc' }, { postNumber: 'asc' }],
    });
  }

  async findOnePost(id: string) {
    const post = await this.prisma.electoralPost.findUnique({
      where: { id },
      include: {
        votingCenter: true,
        _count: { select: { witnesses: true, results: true } },
      },
    });

    if (!post) {
      throw new NotFoundException('Mesa no encontrada');
    }

    return post;
  }

  async removePost(id: string) {
    const post = await this.findOnePost(id);

    await this.prisma.electoralPost.delete({ where: { id } });

    if (post.votingCenterId) {
      await this.syncCenterPostCount(post.votingCenterId);
    }

    return { message: 'Mesa eliminada' };
  }

  async findPostResults(postId: string) {
    return this.prisma.electoralResult.findMany({
      where: { electoralPostId: postId },
      orderBy: { reportedAt: 'desc' },
    });
  }

  async findPostWitnesses(postId: string) {
    return this.prisma.electoralWitness.findMany({
      where: { postId },
      include: this.witnessInclude,
      orderBy: { assignedAt: 'desc' },
    });
  }

  /** Mantiene `totalPosts` sincronizado con las mesas reales. */
  private async syncCenterPostCount(votingCenterId: string) {
    const totalPosts = await this.prisma.electoralPost.count({
      where: { votingCenterId },
    });

    await this.prisma.votingCenter.update({
      where: { id: votingCenterId },
      data: { totalPosts },
    });
  }

  // ==========================================================================
  // Testigos
  // ==========================================================================

  async createWitness(dto: CreateWitnessV2Dto) {
    await this.findOneCenter(dto.votingCenterId);

    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (dto.electoralPostId) {
      const post = await this.prisma.electoralPost.findUnique({
        where: { id: dto.electoralPostId },
        select: { id: true },
      });

      if (!post) {
        throw new NotFoundException('Mesa no encontrada');
      }

      const duplicate = await this.prisma.electoralWitness.findFirst({
        where: { userId: dto.userId, postId: dto.electoralPostId },
        select: { id: true },
      });

      if (duplicate) {
        throw new ConflictException('El usuario ya es testigo de esta mesa');
      }
    }

    return this.prisma.electoralWitness.create({
      data: {
        userId: dto.userId,
        votingCenterId: dto.votingCenterId,
        postId: dto.electoralPostId ?? null,
        type: dto.type,
        status: dto.status ?? WitnessStatus.PENDIENTE,
        notes: dto.notes ?? null,
        emergencyContact: dto.emergencyContact ?? null,
        emergencyPhone: dto.emergencyPhone ?? null,
        metadata: (dto.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      },
      include: this.witnessInclude,
    });
  }

  async findAllWitnesses(filters: WitnessFiltersDto = {}) {
    return this.prisma.electoralWitness.findMany({
      where: {
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.votingCenterId
          ? { votingCenterId: filters.votingCenterId }
          : {}),
        ...(filters.userId ? { userId: filters.userId } : {}),
      },
      include: this.witnessInclude,
      orderBy: { assignedAt: 'desc' },
    });
  }

  async findOneWitness(id: string) {
    const witness = await this.prisma.electoralWitness.findUnique({
      where: { id },
      include: this.witnessInclude,
    });

    if (!witness) {
      throw new NotFoundException('Testigo no encontrado');
    }

    return witness;
  }

  /** Asignación del usuario autenticado, o null si no es testigo. */
  async findMyAssignment(userId: string) {
    return this.prisma.electoralWitness.findFirst({
      where: { userId },
      include: this.witnessInclude,
      orderBy: { assignedAt: 'desc' },
    });
  }

  async updateWitness(id: string, dto: UpdateWitnessV2Dto) {
    await this.findOneWitness(id);

    return this.prisma.electoralWitness.update({
      where: { id },
      data: {
        ...(dto.userId !== undefined ? { userId: dto.userId } : {}),
        ...(dto.votingCenterId !== undefined
          ? { votingCenterId: dto.votingCenterId }
          : {}),
        ...(dto.electoralPostId !== undefined
          ? { postId: dto.electoralPostId }
          : {}),
        ...(dto.type !== undefined ? { type: dto.type } : {}),
        ...(dto.status !== undefined
          ? {
              status: dto.status,
              ...(dto.status === WitnessStatus.CONFIRMADO
                ? { confirmedAt: new Date() }
                : {}),
            }
          : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        ...(dto.emergencyContact !== undefined
          ? { emergencyContact: dto.emergencyContact }
          : {}),
        ...(dto.emergencyPhone !== undefined
          ? { emergencyPhone: dto.emergencyPhone }
          : {}),
        ...(dto.metadata !== undefined
          ? { metadata: dto.metadata as Prisma.InputJsonValue }
          : {}),
      },
      include: this.witnessInclude,
    });
  }

  /** El propio testigo confirma su asignación. */
  async confirmWitness(id: string, userId: string) {
    const witness = await this.findOneWitness(id);

    if (witness.userId !== userId) {
      throw new BadRequestException('Esta asignación pertenece a otro usuario');
    }

    return this.prisma.electoralWitness.update({
      where: { id },
      data: { status: WitnessStatus.CONFIRMADO, confirmedAt: new Date() },
      include: this.witnessInclude,
    });
  }

  async removeWitness(id: string) {
    await this.findOneWitness(id);

    await this.prisma.electoralWitness.delete({ where: { id } });

    return { message: 'Testigo eliminado' };
  }

  async findWitnessCheckIns(witnessId: string) {
    await this.findOneWitness(witnessId);

    return this.prisma.witnessCheckIn.findMany({
      where: { witnessId },
      orderBy: { checkInAt: 'desc' },
    });
  }

  /** Check-in abierto (sin check-out) del testigo, si existe. */
  async findCurrentCheckIn(witnessId: string) {
    await this.findOneWitness(witnessId);

    return this.prisma.witnessCheckIn.findFirst({
      where: { witnessId, checkOutAt: null },
      orderBy: { checkInAt: 'desc' },
    });
  }

  async checkIn(
    witnessId: string,
    userId: string,
    dto: WitnessCheckInV2Dto,
  ) {
    const witness = await this.findOneWitness(witnessId);

    if (witness.userId !== userId) {
      throw new BadRequestException('Esta asignación pertenece a otro usuario');
    }

    const open = await this.prisma.witnessCheckIn.findFirst({
      where: { witnessId, checkOutAt: null },
      select: { id: true },
    });

    if (open) {
      throw new ConflictException('Ya existe un check-in abierto para este testigo');
    }

    const checkIn = await this.prisma.witnessCheckIn.create({
      data: {
        witnessId,
        electoralPostId: dto.electoralPostId,
        checkInAt: new Date(),
        latitude: dto.latitude ?? null,
        longitude: dto.longitude ?? null,
        notes: dto.notes ?? null,
      },
    });

    await this.prisma.electoralWitness.update({
      where: { id: witnessId },
      data: { status: WitnessStatus.ASISTIO, arrivedAt: new Date() },
    });

    return checkIn;
  }

  async checkOut(
    witnessId: string,
    userId: string,
    dto: WitnessCheckOutV2Dto,
  ) {
    const witness = await this.findOneWitness(witnessId);

    if (witness.userId !== userId) {
      throw new BadRequestException('Esta asignación pertenece a otro usuario');
    }

    const open = await this.prisma.witnessCheckIn.findFirst({
      where: { witnessId, checkOutAt: null },
      orderBy: { checkInAt: 'desc' },
    });

    if (!open) {
      throw new NotFoundException('No hay un check-in abierto para este testigo');
    }

    const checkOut = await this.prisma.witnessCheckIn.update({
      where: { id: open.id },
      data: {
        checkOutAt: new Date(),
        checkOutNotes: dto.checkOutNotes ?? null,
        checkOutMetadata:
          dto.latitude !== undefined || dto.longitude !== undefined
            ? ({
                latitude: dto.latitude ?? null,
                longitude: dto.longitude ?? null,
              } as Prisma.InputJsonValue)
            : undefined,
      },
    });

    await this.prisma.electoralWitness.update({
      where: { id: witnessId },
      data: { leftAt: new Date() },
    });

    return checkOut;
  }

  // ==========================================================================
  // Resultados
  // ==========================================================================

  async createResult(dto: CreateElectoralResultV2Dto, reportedBy: string) {
    const post = await this.prisma.electoralPost.findUnique({
      where: { id: dto.electoralPostId },
      select: { id: true },
    });

    if (!post) {
      throw new NotFoundException('Mesa no encontrada');
    }

    const candidateVotes = Object.values(dto.results ?? {}).reduce(
      (sum, votes) => sum + Number(votes || 0),
      0,
    );

    const declared =
      candidateVotes +
      dto.blankVotes +
      dto.nullVotes +
      (dto.unmarkedBallots ?? 0);

    if (declared !== dto.totalVotes) {
      throw new BadRequestException(
        `La suma de votos (${declared}) no coincide con el total reportado (${dto.totalVotes})`,
      );
    }

    return this.prisma.electoralResult.create({
      data: {
        electoralPostId: dto.electoralPostId,
        reportedBy,
        totalVotes: dto.totalVotes,
        blankVotes: dto.blankVotes,
        nullVotes: dto.nullVotes,
        unmarkedBallots: dto.unmarkedBallots ?? 0,
        results: dto.results as Prisma.InputJsonValue,
        e14Photos: (dto.e14Photos ?? []) as Prisma.InputJsonValue,
        observations: dto.notes ?? null,
      },
    });
  }

  async findAllResults(filters: ElectoralResultFiltersDto = {}) {
    return this.prisma.electoralResult.findMany({
      where: {
        ...(filters.electoralPostId
          ? { electoralPostId: filters.electoralPostId }
          : {}),
        ...(filters.votingCenterId
          ? { electoralPost: { votingCenterId: filters.votingCenterId } }
          : {}),
        ...(filters.verified !== undefined ? { verified: filters.verified } : {}),
      },
      include: { electoralPost: { include: { votingCenter: true } } },
      orderBy: { reportedAt: 'desc' },
    });
  }

  async findOneResult(id: string) {
    const result = await this.prisma.electoralResult.findUnique({
      where: { id },
      include: { electoralPost: { include: { votingCenter: true } } },
    });

    if (!result) {
      throw new NotFoundException('Resultado no encontrado');
    }

    return result;
  }

  async updateResult(id: string, dto: UpdateElectoralResultV2Dto) {
    await this.findOneResult(id);

    return this.prisma.electoralResult.update({
      where: { id },
      data: {
        ...(dto.totalVotes !== undefined ? { totalVotes: dto.totalVotes } : {}),
        ...(dto.blankVotes !== undefined ? { blankVotes: dto.blankVotes } : {}),
        ...(dto.nullVotes !== undefined ? { nullVotes: dto.nullVotes } : {}),
        ...(dto.unmarkedBallots !== undefined
          ? { unmarkedBallots: dto.unmarkedBallots }
          : {}),
        ...(dto.results !== undefined
          ? { results: dto.results as Prisma.InputJsonValue }
          : {}),
        ...(dto.e14Photos !== undefined
          ? { e14Photos: dto.e14Photos as Prisma.InputJsonValue }
          : {}),
        ...(dto.notes !== undefined ? { observations: dto.notes } : {}),
      },
    });
  }

  async verifyResult(id: string, verifiedBy: string) {
    await this.findOneResult(id);

    return this.prisma.electoralResult.update({
      where: { id },
      data: { verified: true, verifiedBy, verifiedAt: new Date() },
    });
  }

  async removeResult(id: string) {
    await this.findOneResult(id);

    await this.prisma.electoralResult.delete({ where: { id } });

    return { message: 'Resultado eliminado' };
  }
}
