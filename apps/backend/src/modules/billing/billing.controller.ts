import { Controller, Get, Post, Body, Param, Patch } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BillingService } from './billing.service';
import { CreateUsageDto } from './dto';

@ApiTags('Billing')
@Controller({ path: 'billing', version: '1' })
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post('usage')
  @ApiOperation({ summary: 'Registrar uso de una campaña' })
  @ApiResponse({ status: 201, description: 'Uso registrado exitosamente' })
  recordUsage(@Body() createDto: CreateUsageDto) {
    return this.billingService.recordUsage(createDto);
  }

  @Get('campaigns/:campaignId/usage')
  @ApiOperation({ summary: 'Obtener registros de uso por campaña' })
  @ApiResponse({ status: 200, description: 'Lista de registros de uso' })
  getUsageByCampaign(@Param('campaignId') campaignId: string) {
    return this.billingService.getUsageByCampaign(campaignId);
  }

  @Get('campaigns/:campaignId/summary')
  @ApiOperation({ summary: 'Obtener resumen de facturación de una campaña' })
  @ApiResponse({ status: 200, description: 'Resumen de facturación' })
  getCampaignSummary(@Param('campaignId') campaignId: string) {
    return this.billingService.getCampaignSummary(campaignId);
  }

  @Get('months/:month/usage')
  @ApiOperation({ summary: 'Obtener uso por mes (formato: YYYY-MM)' })
  @ApiResponse({ status: 200, description: 'Lista de uso en el mes' })
  getUsageByMonth(@Param('month') month: string) {
    return this.billingService.getUsageByMonth(month);
  }

  @Get('months/:month/stats')
  @ApiOperation({ summary: 'Obtener estadísticas de facturación por mes' })
  @ApiResponse({ status: 200, description: 'Estadísticas del mes' })
  getMonthlyStats(@Param('month') month: string) {
    return this.billingService.getMonthlyStats(month);
  }

  @Get('unpaid')
  @ApiOperation({ summary: 'Obtener facturas pendientes de pago' })
  @ApiResponse({ status: 200, description: 'Lista de facturas pendientes' })
  getUnpaidInvoices() {
    return this.billingService.getUnpaidInvoices();
  }

  @Patch('usage/:id/mark-paid')
  @ApiOperation({ summary: 'Marcar factura como pagada' })
  @ApiResponse({ status: 200, description: 'Factura marcada como pagada' })
  markAsPaid(@Param('id') id: string) {
    return this.billingService.markAsPaid(id);
  }
}
