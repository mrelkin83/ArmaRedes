import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { eventsApi } from '@/lib/api/events';
import type {
  Event,
  EventRsvp,
  EventReminder,
  CreateEventDto,
  UpdateEventDto,
  CreateRsvpDto,
  CreateReminderDto,
  EventFilters,
} from '@/types/events';
import { toast } from 'sonner';

// Query Keys
export const eventKeys = {
  all: ['events'] as const,
  lists: () => [...eventKeys.all, 'list'] as const,
  list: (filters?: EventFilters) => [...eventKeys.lists(), { filters }] as const,
  details: () => [...eventKeys.all, 'detail'] as const,
  detail: (id: string) => [...eventKeys.details(), id] as const,
  rsvp: (eventId: string) => [...eventKeys.detail(eventId), 'rsvp'] as const,
  reminders: (eventId: string) => [...eventKeys.detail(eventId), 'reminders'] as const,
  attendees: (eventId: string) => [...eventKeys.detail(eventId), 'attendees'] as const,
  myEvents: () => [...eventKeys.all, 'my-events'] as const,
  upcoming: (limit?: number) => [...eventKeys.all, 'upcoming', limit] as const,
};

// Hooks for Events
export function useEvents(filters?: EventFilters) {
  return useQuery({
    queryKey: eventKeys.list(filters),
    queryFn: () => eventsApi.getAll(filters),
  });
}

export function useEvent(id: string) {
  return useQuery({
    queryKey: eventKeys.detail(id),
    queryFn: () => eventsApi.getOne(id),
    enabled: !!id,
  });
}

export function useMyEvents() {
  return useQuery({
    queryKey: eventKeys.myEvents(),
    queryFn: () => eventsApi.getMyEvents(),
  });
}

export function useUpcomingEvents(limit?: number) {
  return useQuery({
    queryKey: eventKeys.upcoming(limit),
    queryFn: () => eventsApi.getUpcoming(limit),
  });
}

// Mutations for Events
export function useCreateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateEventDto) => eventsApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: eventKeys.lists() });
      toast.success('Evento creado exitosamente');
    },
    onError: () => {
      toast.error('Error al crear el evento');
    },
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateEventDto }) => eventsApi.update(id, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: eventKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: eventKeys.lists() });
      toast.success('Evento actualizado exitosamente');
    },
    onError: () => {
      toast.error('Error al actualizar el evento');
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => eventsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: eventKeys.lists() });
      toast.success('Evento eliminado exitosamente');
    },
    onError: () => {
      toast.error('Error al eliminar el evento');
    },
  });
}

// Hooks for RSVP
export function useEventRsvp(eventId: string) {
  return useQuery({
    queryKey: eventKeys.rsvp(eventId),
    queryFn: () => eventsApi.getRsvp(eventId),
    enabled: !!eventId,
  });
}

export function useCreateOrUpdateRsvp() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventId, dto }: { eventId: string; dto: CreateRsvpDto }) =>
      eventsApi.createOrUpdateRsvp(eventId, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: eventKeys.rsvp(variables.eventId) });
      queryClient.invalidateQueries({ queryKey: eventKeys.detail(variables.eventId) });
      queryClient.invalidateQueries({ queryKey: eventKeys.myEvents() });
      toast.success('Confirmación actualizada');
    },
    onError: () => {
      toast.error('Error al actualizar confirmación');
    },
  });
}

export function useDeleteRsvp() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (eventId: string) => eventsApi.deleteRsvp(eventId),
    onSuccess: (_, eventId) => {
      queryClient.invalidateQueries({ queryKey: eventKeys.rsvp(eventId) });
      queryClient.invalidateQueries({ queryKey: eventKeys.detail(eventId) });
      queryClient.invalidateQueries({ queryKey: eventKeys.myEvents() });
      toast.success('Confirmación eliminada');
    },
    onError: () => {
      toast.error('Error al eliminar confirmación');
    },
  });
}

export function useEventAttendees(eventId: string) {
  return useQuery({
    queryKey: eventKeys.attendees(eventId),
    queryFn: () => eventsApi.getAttendees(eventId),
    enabled: !!eventId,
  });
}

// Hooks for Reminders
export function useEventReminders(eventId: string) {
  return useQuery({
    queryKey: eventKeys.reminders(eventId),
    queryFn: () => eventsApi.getReminders(eventId),
    enabled: !!eventId,
  });
}

export function useCreateReminder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventId, dto }: { eventId: string; dto: CreateReminderDto }) =>
      eventsApi.createReminder(eventId, dto),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: eventKeys.reminders(variables.eventId) });
      toast.success('Recordatorio creado');
    },
    onError: () => {
      toast.error('Error al crear recordatorio');
    },
  });
}

export function useDeleteReminder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventId, reminderId }: { eventId: string; reminderId: string }) =>
      eventsApi.deleteReminder(eventId, reminderId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: eventKeys.reminders(variables.eventId) });
      toast.success('Recordatorio eliminado');
    },
    onError: () => {
      toast.error('Error al eliminar recordatorio');
    },
  });
}
