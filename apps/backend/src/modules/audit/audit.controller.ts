import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { AuditFiltersDto } from './dto';

@ApiTags('Audit')
@ApiBearerAuth()
@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @ApiOperation({ summary: 'Listar logs de auditoría con filtros' })
  @ApiResponse({ status: 200, description: 'Lista de logs de auditoría' })
  findAll(@Query() filters: AuditFiltersDto) {
    return this.auditService.findAll(filters);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Obtener estadísticas de auditoría' })
  @ApiResponse({ status: 200, description: 'Estadísticas de auditoría' })
  getStats() {
    return this.auditService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un log de auditoría por ID' })
  @ApiResponse({ status: 200, description: 'Log encontrado' })
  @ApiResponse({ status: 404, description: 'Log no encontrado' })
  findOne(@Param('id') id: string) {
    return this.auditService.findOne(id);
  }
}
