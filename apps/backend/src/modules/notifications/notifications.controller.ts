import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto, UpdateNotificationPreferencesDto } from './dto';

@ApiTags('Notifications')
@Controller({ path: 'campaigns/:campaignId/notifications', version: '1' })
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear nueva notificación' })
  @ApiResponse({ status: 201, description: 'Notificación creada' })
  create(
    @Param('campaignId') campaignId: string,
    @Body() createNotificationDto: CreateNotificationDto,
  ) {
    return this.notificationsService.create(campaignId, createNotificationDto);
  }

  @Get()
  @ApiOperation({ summary: 'Obtener notificaciones del usuario' })
  @ApiQuery({ name: 'isRead', required: false, type: Boolean })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Lista de notificaciones' })
  findAll(
    @Param('campaignId') campaignId: string,
    @Request() req: any,
    @Query('isRead') isRead?: string,
    @Query('type') type?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.notificationsService.findAll(campaignId, req.user.userId, {
      isRead: isRead === 'true' ? true : isRead === 'false' ? false : undefined,
      type,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
    });
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Obtener cantidad de notificaciones no leídas' })
  @ApiResponse({ status: 200, description: 'Cantidad de no leídas' })
  getUnreadCount(@Param('campaignId') campaignId: string, @Request() req: any) {
    return this.notificationsService.getUnreadCount(campaignId, req.user.userId);
  }

  @Get('preferences')
  @ApiOperation({ summary: 'Obtener preferencias de notificaciones' })
  @ApiResponse({ status: 200, description: 'Preferencias de notificaciones' })
  getPreferences(@Param('campaignId') campaignId: string, @Request() req: any) {
    return this.notificationsService.getPreferences(campaignId, req.user.userId);
  }

  @Patch('preferences')
  @ApiOperation({ summary: 'Actualizar preferencias de notificaciones' })
  @ApiResponse({ status: 200, description: 'Preferencias actualizadas' })
  updatePreferences(
    @Param('campaignId') campaignId: string,
    @Request() req: any,
    @Body() updatePreferencesDto: UpdateNotificationPreferencesDto,
  ) {
    return this.notificationsService.updatePreferences(
      campaignId,
      req.user.userId,
      updatePreferencesDto,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener notificación por ID' })
  @ApiResponse({ status: 200, description: 'Detalle de notificación' })
  findOne(@Param('campaignId') campaignId: string, @Param('id') id: string) {
    return this.notificationsService.findOne(campaignId, id);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Marcar notificación como leída' })
  @ApiResponse({ status: 200, description: 'Notificación marcada como leída' })
  markAsRead(
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    return this.notificationsService.markAsRead(campaignId, id, req.user.userId);
  }

  @Post('mark-all-read')
  @ApiOperation({ summary: 'Marcar todas las notificaciones como leídas' })
  @ApiResponse({ status: 200, description: 'Todas las notificaciones marcadas como leídas' })
  markAllAsRead(@Param('campaignId') campaignId: string, @Request() req: any) {
    return this.notificationsService.markAllAsRead(campaignId, req.user.userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar notificación' })
  @ApiResponse({ status: 200, description: 'Notificación eliminada' })
  remove(
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    return this.notificationsService.delete(campaignId, id, req.user.userId);
  }
}
