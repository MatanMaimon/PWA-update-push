// In-memory inbox for demo. For real apps, persist in IndexedDB.
let inbox = []; // [{id,title,line,url,ts}]

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

function showSummary() {
  const count = inbox.length;
  if (count === 0) return;

  const previewLines = inbox.slice(0, 5).map(x => `• ${x.line}`).join('\n');
  const title = count === 1 ? inbox[0].title : `${count} new updates`;
  const body = count === 1 ? inbox[0].line : previewLines + (count > 5 ? `\n+${count - 5} more…` : '');

  return self.registration.showNotification(title, {
    body,
    tag: 'inbox',            // <— coalesces/updates the same card
    renotify: true,
    badge: '/badge.png',
    icon: '/icon.png',
    timestamp: inbox[0].ts,
    data: { items: inbox },
    actions: count === 1
      ? [{ action: 'open_latest', title: 'Open' }]
      : [{ action: 'open_inbox', title: 'View all' }],
  });
}

// Simulated “push” via postMessage
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SIMULATED_PUSH_BATCH') {
    const items = event.data.items || [];
    inbox = [...items, ...inbox].slice(0, 20); // cap length
    event.waitUntil(showSummary());
  }
});

// Real Push endpoint would call the same logic
self.addEventListener('push', (event) => {
  const payload = (() => { try { return event.data?.json() || {}; } catch { return {}; } })();
  const item = {
    id: payload.id ?? crypto.randomUUID(),
    title: payload.title ?? 'New item',
    line: payload.line ?? payload.body ?? 'You have a new update',
    url: payload.url ?? '/inbox',
    ts: payload.ts ?? Date.now(),
  };
  inbox = [item, ...inbox].slice(0, 20);
  event.waitUntil(showSummary());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const { action } = event;
  const { items = [] } = event.notification.data || {};
  const targetUrl = (action === 'open_latest' && items[0]?.url) || '/inbox';

  event.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      try { await c.navigate(targetUrl); } catch {}
      if ('focus' in c) return c.focus();
    }
    return clients.openWindow(targetUrl);
  })());
});
