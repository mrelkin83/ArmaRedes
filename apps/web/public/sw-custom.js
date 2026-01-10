// Custom Service Worker for ArmaRedes
// Handles background sync for offline electoral data

const SYNC_TAG_CHECK_IN = 'sync-check-in';
const SYNC_TAG_RESULTS = 'sync-results';
const PENDING_QUEUE = 'pending-requests';

// Listen for background sync events
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync event:', event.tag);

  if (event.tag === SYNC_TAG_CHECK_IN) {
    event.waitUntil(syncCheckIns());
  } else if (event.tag === SYNC_TAG_RESULTS) {
    event.waitUntil(syncResults());
  }
});

// Sync pending check-ins
async function syncCheckIns() {
  try {
    const cache = await caches.open(PENDING_QUEUE);
    const requests = await cache.keys();

    const checkInRequests = requests.filter((req) =>
      req.url.includes('/api/electoral/witnesses/check-in')
    );

    console.log(`[SW] Syncing ${checkInRequests.length} pending check-ins`);

    for (const request of checkInRequests) {
      try {
        const response = await fetch(request.clone());

        if (response.ok) {
          // Remove from pending queue on success
          await cache.delete(request);
          console.log('[SW] Check-in synced successfully');

          // Notify the client
          await notifyClients({
            type: 'SYNC_SUCCESS',
            action: 'check-in',
            message: 'Check-in sincronizado correctamente',
          });
        }
      } catch (error) {
        console.error('[SW] Failed to sync check-in:', error);
      }
    }
  } catch (error) {
    console.error('[SW] Background sync failed:', error);
  }
}

// Sync pending results
async function syncResults() {
  try {
    const cache = await caches.open(PENDING_QUEUE);
    const requests = await cache.keys();

    const resultRequests = requests.filter((req) =>
      req.url.includes('/api/electoral/results')
    );

    console.log(`[SW] Syncing ${resultRequests.length} pending results`);

    for (const request of resultRequests) {
      try {
        const response = await fetch(request.clone());

        if (response.ok) {
          await cache.delete(request);
          console.log('[SW] Result synced successfully');

          await notifyClients({
            type: 'SYNC_SUCCESS',
            action: 'result',
            message: 'Resultado sincronizado correctamente',
          });
        }
      } catch (error) {
        console.error('[SW] Failed to sync result:', error);
      }
    }
  } catch (error) {
    console.error('[SW] Background sync failed:', error);
  }
}

// Queue request for background sync
async function queueRequest(request) {
  const cache = await caches.open(PENDING_QUEUE);
  await cache.put(request, new Response(null, { status: 202 }));
  console.log('[SW] Request queued for sync:', request.url);
}

// Notify all clients
async function notifyClients(message) {
  const clients = await self.clients.matchAll();
  clients.forEach((client) => {
    client.postMessage(message);
  });
}

// Enhanced fetch handler for offline support
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Handle POST requests for check-ins and results
  if (request.method === 'POST') {
    // Check-in endpoint
    if (url.pathname.includes('/api/electoral/witnesses/check-in')) {
      event.respondWith(
        fetch(request.clone())
          .then((response) => {
            if (response.ok) {
              return response;
            }
            throw new Error('Network response was not ok');
          })
          .catch(async () => {
            // Queue for background sync
            await queueRequest(request.clone());

            // Register background sync
            try {
              await self.registration.sync.register(SYNC_TAG_CHECK_IN);
            } catch (error) {
              console.error('[SW] Background sync registration failed:', error);
            }

            // Return optimistic response
            return new Response(
              JSON.stringify({
                success: true,
                queued: true,
                message: 'Check-in guardado. Se sincronizará cuando haya conexión.',
              }),
              {
                status: 202,
                headers: { 'Content-Type': 'application/json' },
              }
            );
          })
      );
      return;
    }

    // Results endpoint
    if (url.pathname.includes('/api/electoral/results')) {
      event.respondWith(
        fetch(request.clone())
          .then((response) => {
            if (response.ok) {
              return response;
            }
            throw new Error('Network response was not ok');
          })
          .catch(async () => {
            await queueRequest(request.clone());

            try {
              await self.registration.sync.register(SYNC_TAG_RESULTS);
            } catch (error) {
              console.error('[SW] Background sync registration failed:', error);
            }

            return new Response(
              JSON.stringify({
                success: true,
                queued: true,
                message: 'Resultado guardado. Se sincronizará cuando haya conexión.',
              }),
              {
                status: 202,
                headers: { 'Content-Type': 'application/json' },
              }
            );
          })
      );
      return;
    }
  }
});

// Push notification handler
self.addEventListener('push', (event) => {
  console.log('[SW] Push notification received');

  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    console.error('[SW] Error parsing push data:', error);
  }

  const title = data.title || 'ArmaRedes';
  const options = {
    body: data.message || data.body || 'Tienes una nueva notificación',
    icon: '/icon-192x192.png',
    badge: '/badge-72x72.png',
    vibrate: [200, 100, 200],
    data: data.data || {},
    actions: data.actions || [],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Notification click handler
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked');

  event.notification.close();

  const urlToOpen = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Check if there's already a window open
      for (const client of clientList) {
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }

      // Open new window if no matching client found
      if (self.clients.openWindow) {
        return self.clients.openWindow(urlToOpen);
      }
    })
  );
});

// Periodic background sync (if supported)
self.addEventListener('periodicsync', (event) => {
  console.log('[SW] Periodic sync event:', event.tag);

  if (event.tag === 'sync-pending-data') {
    event.waitUntil(syncAllPendingData());
  }
});

async function syncAllPendingData() {
  await syncCheckIns();
  await syncResults();
}

console.log('[SW] Custom service worker loaded');
