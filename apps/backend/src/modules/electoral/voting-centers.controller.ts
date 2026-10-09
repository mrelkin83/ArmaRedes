import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  Request,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
} from '@nestjs/swagger';
import { Roles } from '@/common/decorators';
import { ROLES } from '@/shared/constants/permissions';
import { VotingCentersService } from './voting-centers.service';
import { FileStorageService } from './file-storage.service';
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
 * Endpoints de centros de votación, testigos y resultados.
 *
 * Se declaran en un controlador aparte para no alterar el contrato del
 * `ElectoralController` original (puestos, incidentes y jornada electoral).
 */
@ApiTags('Electoral')
@ApiBearerAuth()
@Controller('electoral')
export class VotingCentersController {
  constructor(
    private readonly service: VotingCentersService,
    private readonly fileStorage: FileStorageService,
  ) {}

  // ==========================================================================
  // Centros de votación
  // ==========================================================================

  @Post('voting-centers')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Crear centro de votación' })
  @ApiResponse({ status: 201, description: 'Centro creado' })
  createCenter(@Body() dto: CreateVotingCenterDto) {
    return this.service.createCenter(dto);
  }

  @Get('voting-centers')
  @ApiOperation({ summary: 'Listar centros de votación' })
  findAllCenters(@Query() filters: VotingCenterFiltersDto) {
    return this.service.findAllCenters(filters);
  }

  @Get('voting-centers/:id')
  @ApiOperation({ summary: 'Obtener centro de votación' })
  findOneCenter(@Param('id') id: string) {
    return this.service.findOneCenter(id);
  }

  @Get('voting-centers/:id/posts')
  @ApiOperation({ summary: 'Mesas de un centro de votación' })
  findCenterPosts(@Param('id') id: string) {
    return this.service.findCenterPosts(id);
  }

  @Get('voting-centers/:id/witnesses')
  @ApiOperation({ summary: 'Testigos de un centro de votación' })
  findCenterWitnesses(@Param('id') id: string) {
    return this.service.findCenterWitnesses(id);
  }

  @Patch('voting-centers/:id')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Actualizar centro de votación' })
  updateCenter(@Param('id') id: string, @Body() dto: UpdateVotingCenterDto) {
    return this.service.updateCenter(id, dto);
  }

  @Delete('voting-centers/:id')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Eliminar centro de votación' })
  removeCenter(@Param('id') id: string) {
    return this.service.removeCenter(id);
  }

  // ==========================================================================
  // Mesas
  // ==========================================================================

  @Post('posts')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Crear mesa dentro de un centro de votación' })
  createPost(@Body() dto: CreateElectoralPostV2Dto) {
    return this.service.createPost(dto);
  }

  @Patch('posts/:id')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Actualizar mesa de un centro de votación' })
  updatePost(@Param('id') id: string, @Body() dto: UpdateElectoralPostV2Dto) {
    return this.service.updatePost(id, dto);
  }

  @Get('posts')
  @ApiOperation({ summary: 'Listar mesas' })
  findAllPosts(@Query('votingCenterId') votingCenterId?: string) {
    return this.service.findAllPosts(votingCenterId);
  }

  @Get('posts/:id')
  @ApiOperation({ summary: 'Obtener mesa' })
  findOnePost(@Param('id') id: string) {
    return this.service.findOnePost(id);
  }

  @Delete('posts/:id')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Eliminar mesa' })
  removePost(@Param('id') id: string) {
    return this.service.removePost(id);
  }

  @Get('posts/:id/results')
  @ApiOperation({ summary: 'Resultados reportados de una mesa' })
  findPostResults(@Param('id') id: string) {
    return this.service.findPostResults(id);
  }

  @Get('posts/:id/witnesses')
  @ApiOperation({ summary: 'Testigos asignados a una mesa' })
  findPostWitnesses(@Param('id') id: string) {
    return this.service.findPostWitnesses(id);
  }

  // ==========================================================================
  // Testigos
  // ==========================================================================

  @Get('witnesses/my-assignment')
  @ApiOperation({ summary: 'Mi asignación como testigo' })
  findMyAssignment(@Request() req: any) {
    return this.service.findMyAssignment(req.user.userId);
  }

  @Get('witnesses')
  @ApiOperation({ summary: 'Listar testigos con filtros' })
  findAllWitnesses(@Query() filters: WitnessFiltersDto) {
    return this.service.findAllWitnesses(filters);
  }

  @Get('witnesses/:id/checkins')
  @ApiOperation({ summary: 'Historial de check-ins de un testigo' })
  findWitnessCheckIns(@Param('id') id: string) {
    return this.service.findWitnessCheckIns(id);
  }

  @Get('witnesses/:id/checkins/current')
  @ApiOperation({ summary: 'Check-in abierto de un testigo' })
  findCurrentCheckIn(@Param('id') id: string) {
    return this.service.findCurrentCheckIn(id);
  }

  @Get('witnesses/:id')
  @ApiOperation({ summary: 'Obtener testigo' })
  findOneWitness(@Param('id') id: string) {
    return this.service.findOneWitness(id);
  }

  @Post('witnesses')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL, ROLES.COORDINADOR)
  @ApiOperation({ summary: 'Asignar testigo a un centro/mesa' })
  createWitness(@Body() dto: CreateWitnessV2Dto) {
    return this.service.createWitness(dto);
  }

  @Patch('witnesses/:id')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL, ROLES.COORDINADOR)
  @ApiOperation({ summary: 'Actualizar testigo' })
  updateWitness(@Param('id') id: string, @Body() dto: UpdateWitnessV2Dto) {
    return this.service.updateWitness(id, dto);
  }

  @Post('witnesses/:id/checkin')
  @ApiOperation({ summary: 'Registrar llegada al puesto' })
  checkIn(
    @Param('id') id: string,
    @Body() dto: WitnessCheckInV2Dto,
    @Request() req: any,
  ) {
    return this.service.checkIn(id, req.user.userId, dto);
  }

  @Post('witnesses/:id/checkout')
  @ApiOperation({ summary: 'Registrar salida del puesto' })
  checkOut(
    @Param('id') id: string,
    @Body() dto: WitnessCheckOutV2Dto,
    @Request() req: any,
  ) {
    return this.service.checkOut(id, req.user.userId, dto);
  }

  @Delete('witnesses/:id')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL, ROLES.COORDINADOR)
  @ApiOperation({ summary: 'Eliminar testigo' })
  removeWitness(@Param('id') id: string) {
    return this.service.removeWitness(id);
  }

  @Post('witnesses/:id/confirm')
  @ApiOperation({ summary: 'Confirmar mi asignación como testigo' })
  confirmWitness(@Param('id') id: string, @Request() req: any) {
    return this.service.confirmWitness(id, req.user.userId);
  }

  // ==========================================================================
  // Resultados
  // ==========================================================================

  @Post('results/upload-e14')
  @ApiOperation({ summary: 'Subir foto del formulario E-14' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadE14(@UploadedFile() file: any) {
    if (!file) {
      throw new BadRequestException('No se recibió ningún archivo');
    }

    return this.fileStorage.saveE14Photo(file);
  }

  @Get('results')
  @ApiOperation({ summary: 'Listar resultados' })
  findAllResults(@Query() filters: ElectoralResultFiltersDto) {
    return this.service.findAllResults(filters);
  }

  @Post('results')
  @ApiOperation({ summary: 'Reportar resultados de una mesa' })
  createResult(@Body() dto: CreateElectoralResultV2Dto, @Request() req: any) {
    return this.service.createResult(dto, req.user.userId);
  }

  @Get('results/:id')
  @ApiOperation({ summary: 'Obtener resultado' })
  findOneResult(@Param('id') id: string) {
    return this.service.findOneResult(id);
  }

  @Patch('results/:id')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Actualizar resultado' })
  updateResult(@Param('id') id: string, @Body() dto: UpdateElectoralResultV2Dto) {
    return this.service.updateResult(id, dto);
  }

  @Post('results/:id/verify')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Verificar resultado' })
  verifyResult(@Param('id') id: string, @Request() req: any) {
    return this.service.verifyResult(id, req.user.userId);
  }

  @Delete('results/:id')
  @Roles(ROLES.CAMPAIGN_ADMIN, ROLES.COMANDO_CENTRAL)
  @ApiOperation({ summary: 'Eliminar resultado' })
  removeResult(@Param('id') id: string) {
    return this.service.removeResult(id);
  }
}
