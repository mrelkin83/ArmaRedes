import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/authStore';

/**
 * Conexión compartida al namespace /notifications del backend.
 * Se cuenta cuántos consumidores la usan (campana de notificaciones,
 * celebraciones, etc.) para no abrir sockets duplicados.
 */

function getSocketOrigin(): string {
  const explicit = process.env.NEXT_PUBLIC_WS_URL;
  if (explicit) return explicit.replace(/\/$/, '');
  const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';
  try {
    return new URL(api).origin;
  } catch {
    return 'http://localhost:3001';
  }
}

let socket: Socket | null = null;
let refCount = 0;
let releaseTimer: ReturnType<typeof setTimeout> | null = null;

export function acquireNotificationsSocket(): Socket | null {
  const token = useAuthStore.getState().accessToken;
  if (!token) return null;

  if (releaseTimer) {
    clearTimeout(releaseTimer);
    releaseTimer = null;
  }

  if (!socket) {
    socket = io(`${getSocketOrigin()}/notifications`, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      // Sin límite: tras un reinicio o despliegue del backend el cliente debe volver solo.
      reconnectionAttempts: Infinity,
    });
  }
  refCount += 1;
  return socket;
}

export function releaseNotificationsSocket(): void {
  refCount = Math.max(0, refCount - 1);
  if (refCount > 0 || releaseTimer) return;
  // Pequeña espera para tolerar remontajes (React Strict Mode, cambios de página)
  releaseTimer = setTimeout(() => {
    releaseTimer = null;
    if (refCount === 0 && socket) {
      socket.disconnect();
      socket = null;
    }
  }, 500);
}
