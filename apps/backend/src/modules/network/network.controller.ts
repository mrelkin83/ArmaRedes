import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { OptionalIntPipe } from '@/common/pipes/optional-int.pipe';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { NetworkService } from './network.service';
import { AddRecruitDto } from './dto';

@ApiTags('Network')
@Controller({ path: 'network', version: '1' })
export class NetworkController {
  constructor(private readonly networkService: NetworkService) {}

  @Post('recruits')
  @ApiOperation({ summary: 'Agregar un recluta a la red' })
  @ApiResponse({ status: 201, description: 'Recluta agregado exitosamente' })
  addRecruit(@Body() addRecruitDto: AddRecruitDto) {
    return this.networkService.addRecruit(addRecruitDto);
  }

  @Get('users/:userId/direct-recruits')
  @ApiOperation({ summary: 'Obtener reclutados directos de un usuario' })
  @ApiResponse({ status: 200, description: 'Lista de reclutados directos' })
  getDirectRecruits(@Param('userId') userId: string) {
    return this.networkService.getDirectRecruits(userId);
  }

  @Get('users/:userId/downline')
  @ApiOperation({ summary: 'Obtener toda la red descendente (downline)' })
  @ApiQuery({ name: 'maxDepth', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Red descendente completa' })
  getDownlineNetwork(
    @Param('userId') userId: string,
    // ParseIntPipe({optional}) no sirve aquí: el ValidationPipe global ya
    // convierte el parámetro ausente en NaN y la validación fallaba con 400.
    @Query('maxDepth', new OptionalIntPipe({ min: 1, max: 20 })) maxDepth?: number,
  ) {
    return this.networkService.getDownlineNetwork(userId, maxDepth);
  }

  @Get('users/:userId/upline')
  @ApiOperation({ summary: 'Obtener cadena ascendente (upline)' })
  @ApiResponse({ status: 200, description: 'Cadena de reclutadores' })
  getUplineChain(@Param('userId') userId: string) {
    return this.networkService.getUplineChain(userId);
  }

  @Get('users/:userId/stats')
  @ApiOperation({ summary: 'Obtener estadísticas de red de un usuario' })
  @ApiResponse({ status: 200, description: 'Estadísticas de la red' })
  getNetworkStats(@Param('userId') userId: string) {
    return this.networkService.getNetworkStats(userId);
  }

  @Get('users/:userId/tree')
  @ApiOperation({ summary: 'Obtener árbol jerárquico de red' })
  @ApiQuery({ name: 'maxDepth', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Árbol jerárquico de la red' })
  getNetworkTree(
    @Param('userId') userId: string,
    // ParseIntPipe({optional}) no sirve aquí: el ValidationPipe global ya
    // convierte el parámetro ausente en NaN y la validación fallaba con 400.
    @Query('maxDepth', new OptionalIntPipe({ min: 1, max: 20 })) maxDepth?: number,
  ) {
    return this.networkService.getNetworkTree(userId, maxDepth || 3);
  }
}
