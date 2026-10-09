import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery, ApiParam, ApiResponse } from '@nestjs/swagger';
import { GenealogyService } from './genealogy.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '@/shared/constants/permissions';

/**
 * 🔴 CONTRATO TÉCNICO: Controller del Árbol de Poder
 * Endpoints para visualización genealógica
 */

@ApiTags('genealogy')
@ApiBearerAuth()
@Controller('genealogy')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GenealogyController {
  constructor(private readonly genealogyService: GenealogyService) {}

  @Get('tree')
  @Roles(
    ROLES.CAMPAIGN_ADMIN,
    ROLES.COMANDO_CENTRAL,
    ROLES.LIDER_NODO,
    ROLES.COORDINADOR,
    ROLES.ACTIVISTA,
    ROLES.TESTIGO_ELECTORAL,
    ROLES.AUDITOR,
  )
  @ApiOperation({
    summary: '🔴 Obtener Árbol Genealógico',
    description: `
      Retorna el árbol genealógico completo del usuario autenticado.
      Usa closure table para queries O(1).

      **Estructura del árbol:**
      - Nodos con hijos directos
      - Profundidad configurable (maxDepth)
      - Incluye información de rango, puntos, rol
      - Soporta expand/collapse en frontend (D3.js)
    `,
  })
  @ApiQuery({
    name: 'maxDepth',
    required: false,
    type: Number,
    description: 'Profundidad máxima del árbol (default: 5)',
    example: 5,
  })
  @ApiResponse({
    status: 200,
    description: 'Árbol genealógico retornado exitosamente',
    schema: {
      example: {
        id: 'user-1',
        fullName: 'Carlos Rodríguez',
        email: 'carlos@example.com',
        role: 'ADMIN',
        points: 1500,
        hierarchyLevel: 0,
        currentRank: { name: 'Líder Nacional', icon: '👑' },
        children: [
          {
            id: 'user-2',
            fullName: 'María García',
            role: 'LIDER',
            points: 800,
            hierarchyLevel: 1,
            children: [],
          },
        ],
      },
    },
  })
  async getMyTree(@Req() req: any, @Query('maxDepth') maxDepth?: string) {
    const { campaignId, userId } = req.user;
    const depth = maxDepth ? parseInt(maxDepth, 10) : 5;

    return this.genealogyService.getTree(campaignId, userId, depth);
  }

  @Get('tree/:userId')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL, ROLES.LIDER_NODO)
  @ApiOperation({
    summary: 'Obtener árbol de otro usuario (Admin/Leader)',
    description: 'Permite a administradores y líderes ver el árbol genealógico de cualquier usuario',
  })
  @ApiParam({ name: 'userId', description: 'ID del usuario', type: String })
  @ApiQuery({ name: 'maxDepth', required: false, type: Number })
  async getUserTree(
    @Req() req: any,
    @Param('userId') userId: string,
    @Query('maxDepth') maxDepth?: string,
  ) {
    const { campaignId } = req.user;
    const depth = maxDepth ? parseInt(maxDepth, 10) : 5;

    return this.genealogyService.getTree(campaignId, userId, depth);
  }

  @Get('stats')
  @Roles(
    ROLES.CAMPAIGN_ADMIN,
    ROLES.COMANDO_CENTRAL,
    ROLES.LIDER_NODO,
    ROLES.COORDINADOR,
    ROLES.ACTIVISTA,
    ROLES.TESTIGO_ELECTORAL,
    ROLES.AUDITOR,
  )
  @ApiOperation({
    summary: '📊 Estadísticas Genealógicas',
    description: `
      Retorna estadísticas completas de la red genealógica:
      - Total de descendientes (closure table - O(1))
      - Hijos directos
      - Profundidad máxima del árbol
      - Puntos acumulados de toda la red
      - Miembros activos (últimos 30 días)
      - Tasas de crecimiento (diario, semanal, mensual)
      - Análisis de ramas (strongest/weakest)
    `,
  })
  @ApiResponse({
    status: 200,
    description: 'Estadísticas retornadas exitosamente',
    schema: {
      example: {
        totalDescendants: 125,
        directChildren: 5,
        maxDepth: 4,
        totalPoints: 15000,
        activeMembers: 98,
        growthRate: { daily: 3, weekly: 15, monthly: 45 },
        branchStats: [
          { childName: 'María García', descendantCount: 50, totalPoints: 7500 },
        ],
      },
    },
  })
  async getMyStats(@Req() req: any) {
    const { campaignId, userId } = req.user;
    return this.genealogyService.getStats(campaignId, userId);
  }

  @Get('stats/:userId')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL, ROLES.LIDER_NODO)
  @ApiOperation({ summary: 'Estadísticas de otro usuario' })
  @ApiParam({ name: 'userId', type: String })
  async getUserStats(@Req() req: any, @Param('userId') userId: string) {
    const { campaignId } = req.user;
    return this.genealogyService.getStats(campaignId, userId);
  }

  @Get('path')
  @Roles(
    ROLES.CAMPAIGN_ADMIN,
    ROLES.COMANDO_CENTRAL,
    ROLES.LIDER_NODO,
    ROLES.COORDINADOR,
    ROLES.ACTIVISTA,
    ROLES.TESTIGO_ELECTORAL,
    ROLES.AUDITOR,
  )
  @ApiOperation({
    summary: 'Ruta Genealógica',
    description: 'Retorna la ruta desde la raíz del árbol hasta el usuario actual',
  })
  @ApiResponse({
    status: 200,
    description: 'Ruta genealógica retornada',
    schema: {
      example: [
        { id: 'user-1', fullName: 'Root User', hierarchyLevel: 0 },
        { id: 'user-2', fullName: 'Parent User', hierarchyLevel: 1 },
        { id: 'user-3', fullName: 'Current User', hierarchyLevel: 2 },
      ],
    },
  })
  async getMyPath(@Req() req: any) {
    const { userId } = req.user;
    return this.genealogyService.getPath(userId);
  }

  @Get('search')
  @Roles(
    ROLES.CAMPAIGN_ADMIN,
    ROLES.COMANDO_CENTRAL,
    ROLES.LIDER_NODO,
    ROLES.COORDINADOR,
    ROLES.ACTIVISTA,
    ROLES.TESTIGO_ELECTORAL,
    ROLES.AUDITOR,
  )
  @ApiOperation({
    summary: 'Buscar en Árbol Genealógico',
    description: 'Busca usuarios dentro de tu red genealógica por nombre o email',
  })
  @ApiQuery({
    name: 'q',
    description: 'Término de búsqueda (mínimo 2 caracteres)',
    type: String,
    example: 'María',
  })
  @ApiResponse({ status: 200, description: 'Resultados de búsqueda' })
  async searchInMyTree(@Req() req: any, @Query('q') query: string) {
    const { userId } = req.user;

    if (!query || query.trim().length < 2) {
      return [];
    }

    return this.genealogyService.searchInTree(userId, query);
  }
}
