export enum EventType {
  MITIN = 'MITIN',
  REUNION = 'REUNION',
  CAPACITACION = 'CAPACITACION',
  PUERTA_A_PUERTA = 'PUERTA_A_PUERTA',
  RECORRIDO = 'RECORRIDO',
  ENCUENTRO_COMUNITARIO = 'ENCUENTRO_COMUNITARIO',
  CONFERENCIA_PRENSA = 'CONFERENCIA_PRENSA',
  OTRO = 'OTRO',
}

export enum EventStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

export enum RsvpStatus {
  GOING = 'GOING',
  MAYBE = 'MAYBE',
  NOT_GOING = 'NOT_GOING',
}

export enum ReminderType {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  IN_APP = 'IN_APP',
  PUSH = 'PUSH',
}

export enum ReminderTiming {
  ONE_HOUR_BEFORE = 'ONE_HOUR_BEFORE',
  THREE_HOURS_BEFORE = 'THREE_HOURS_BEFORE',
  ONE_DAY_BEFORE = 'ONE_DAY_BEFORE',
  THREE_DAYS_BEFORE = 'THREE_DAYS_BEFORE',
  ONE_WEEK_BEFORE = 'ONE_WEEK_BEFORE',
  CUSTOM = 'CUSTOM',
}

export interface Event {
  id: string;
  title: string;
  description?: string;
  type: EventType;
  status: EventStatus;
  startDate: string;
  endDate: string;
  location?: string;
  geoLocation?: {
    lat: number;
    lng: number;
    address?: string;
  };
  territoryId?: string;
  territory?: {
    id: string;
    name: string;
    type: string;
  };
  createdBy: string;
  maxAttendees?: number;
  image?: string;
  metadata?: any;
  createdAt: string;
  updatedAt: string;
  _count?: {
    rsvps: number;
  };
  userRsvp?: EventRsvp;
}

export interface EventRsvp {
  id: string;
  eventId: string;
  userId: string;
  status: RsvpStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventReminder {
  id: string;
  eventId: string;
  userId: string;
  type: ReminderType;
  timing: ReminderTiming;
  minutesBefore?: number;
  reminderTime: string;
  sent: boolean;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventDto {
  title: string;
  description?: string;
  type: EventType;
  status?: EventStatus;
  startDate: string;
  endDate: string;
  location?: string;
  geoLocation?: {
    lat: number;
    lng: number;
    address?: string;
  };
  territoryId?: string;
  maxAttendees?: number;
  image?: string;
  metadata?: any;
}

export interface UpdateEventDto {
  title?: string;
  description?: string;
  type?: EventType;
  status?: EventStatus;
  startDate?: string;
  endDate?: string;
  location?: string;
  geoLocation?: {
    lat: number;
    lng: number;
    address?: string;
  };
  territoryId?: string;
  maxAttendees?: number;
  image?: string;
  metadata?: any;
}

export interface CreateRsvpDto {
  status: RsvpStatus;
  notes?: string;
}

export interface CreateReminderDto {
  type: ReminderType;
  timing: ReminderTiming;
  minutesBefore?: number;
}

export interface EventFilters {
  type?: EventType;
  status?: EventStatus;
  territoryId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  [EventType.MITIN]: 'Mitin',
  [EventType.REUNION]: 'Reunión',
  [EventType.CAPACITACION]: 'Capacitación',
  [EventType.PUERTA_A_PUERTA]: 'Puerta a Puerta',
  [EventType.RECORRIDO]: 'Recorrido',
  [EventType.ENCUENTRO_COMUNITARIO]: 'Encuentro Comunitario',
  [EventType.CONFERENCIA_PRENSA]: 'Conferencia de Prensa',
  [EventType.OTRO]: 'Otro',
};

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  [EventStatus.DRAFT]: 'Borrador',
  [EventStatus.PUBLISHED]: 'Publicado',
  [EventStatus.CANCELLED]: 'Cancelado',
  [EventStatus.COMPLETED]: 'Completado',
};

export const RSVP_STATUS_LABELS: Record<RsvpStatus, string> = {
  [RsvpStatus.GOING]: 'Asistiré',
  [RsvpStatus.MAYBE]: 'Tal vez',
  [RsvpStatus.NOT_GOING]: 'No asistiré',
};

export const REMINDER_TIMING_LABELS: Record<ReminderTiming, string> = {
  [ReminderTiming.ONE_HOUR_BEFORE]: '1 hora antes',
  [ReminderTiming.THREE_HOURS_BEFORE]: '3 horas antes',
  [ReminderTiming.ONE_DAY_BEFORE]: '1 día antes',
  [ReminderTiming.THREE_DAYS_BEFORE]: '3 días antes',
  [ReminderTiming.ONE_WEEK_BEFORE]: '1 semana antes',
  [ReminderTiming.CUSTOM]: 'Personalizado',
};
