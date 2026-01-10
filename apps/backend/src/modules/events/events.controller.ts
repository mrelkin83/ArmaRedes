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
import { EventsService } from './events.service';
import { EventRemindersService } from './reminders.service';
import { CreateEventDto, UpdateEventDto, RsvpEventDto } from './dto';
import { CreateReminderDto } from './dto/create-reminder.dto';

@ApiTags('Events')
@Controller({ path: 'campaigns/:campaignId/events', version: '1' })
export class EventsController {
  constructor(
    private readonly eventsService: EventsService,
    private readonly remindersService: EventRemindersService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Crear nuevo evento' })
  @ApiResponse({ status: 201, description: 'Evento creado exitosamente' })
  create(
    @Param('campaignId') campaignId: string,
    @Body() createEventDto: CreateEventDto,
    @Request() req: any,
  ) {
    return this.eventsService.create(campaignId, createEventDto, req.user.userId);
  }

  @Get()
  @ApiOperation({ summary: 'Obtener todos los eventos' })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'territoryId', required: false })
  @ApiQuery({ name: 'upcoming', required: false, type: Boolean })
  @ApiQuery({ name: 'past', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: 'Lista de eventos' })
  findAll(
    @Param('campaignId') campaignId: string,
    @Query('type') type?: string,
    @Query('territoryId') territoryId?: string,
    @Query('upcoming') upcoming?: string,
    @Query('past') past?: string,
  ) {
    return this.eventsService.findAll(campaignId, {
      type,
      territoryId,
      upcoming: upcoming === 'true',
      past: past === 'true',
    });
  }

  @Get('my-events')
  @ApiOperation({ summary: 'Obtener mis eventos' })
  @ApiQuery({ name: 'upcoming', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: 'Mis eventos' })
  getMyEvents(
    @Param('campaignId') campaignId: string,
    @Request() req: any,
    @Query('upcoming') upcoming?: string,
  ) {
    return this.eventsService.getMyEvents(
      campaignId,
      req.user.userId,
      upcoming !== 'false',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener evento por ID' })
  @ApiResponse({ status: 200, description: 'Detalle del evento' })
  findOne(@Param('campaignId') campaignId: string, @Param('id') id: string) {
    return this.eventsService.findOne(campaignId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar evento' })
  @ApiResponse({ status: 200, description: 'Evento actualizado' })
  update(
    @Param('campaignId') campaignId: string,
    @Param('id') id: string,
    @Body() updateEventDto: UpdateEventDto,
  ) {
    return this.eventsService.update(campaignId, id, updateEventDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar evento' })
  @ApiResponse({ status: 200, description: 'Evento eliminado' })
  remove(@Param('campaignId') campaignId: string, @Param('id') id: string) {
    return this.eventsService.remove(campaignId, id);
  }

  @Post(':id/rsvp')
  @ApiOperation({ summary: 'Confirmar asistencia a evento' })
  @ApiResponse({ status: 200, description: 'RSVP registrado' })
  rsvp(
    @Param('campaignId') campaignId: string,
    @Param('id') eventId: string,
    @Body() rsvpDto: RsvpEventDto,
    @Request() req: any,
  ) {
    return this.eventsService.rsvp(campaignId, eventId, req.user.userId, rsvpDto);
  }

  @Get(':id/attendees')
  @ApiOperation({ summary: 'Obtener lista de asistentes' })
  @ApiQuery({ name: 'status', required: false })
  @ApiResponse({ status: 200, description: 'Lista de asistentes' })
  getAttendees(
    @Param('campaignId') campaignId: string,
    @Param('id') eventId: string,
    @Query('status') status?: string,
  ) {
    return this.eventsService.getAttendees(campaignId, eventId, status);
  }

  @Post(':id/reminders')
  @ApiOperation({ summary: 'Crear recordatorio para evento' })
  @ApiResponse({ status: 201, description: 'Recordatorio creado' })
  createReminder(
    @Param('campaignId') campaignId: string,
    @Param('id') eventId: string,
    @Body() reminderDto: CreateReminderDto,
    @Request() req: any,
  ) {
    return this.remindersService.createReminder(campaignId, req.user.userId, {
      ...reminderDto,
      eventId,
    });
  }

  @Get(':id/reminders')
  @ApiOperation({ summary: 'Obtener mis recordatorios de un evento' })
  @ApiResponse({ status: 200, description: 'Lista de recordatorios' })
  getEventReminders(
    @Param('campaignId') campaignId: string,
    @Param('id') eventId: string,
    @Request() req: any,
  ) {
    return this.remindersService.getUserEventReminders(campaignId, eventId, req.user.userId);
  }

  @Delete('reminders/:reminderId')
  @ApiOperation({ summary: 'Eliminar recordatorio' })
  @ApiResponse({ status: 200, description: 'Recordatorio eliminado' })
  deleteReminder(
    @Param('campaignId') campaignId: string,
    @Param('reminderId') reminderId: string,
    @Request() req: any,
  ) {
    return this.remindersService.deleteReminder(campaignId, reminderId, req.user.userId);
  }
}
