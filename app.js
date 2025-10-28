const logEl = document.getElementById('log');

const swReady = (async () => {
  if (!('serviceWorker' in navigator)) throw new Error('SW not supported');
  const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  await navigator.serviceWorker.ready;
  log('Service worker ready');
  return reg;
})().catch(err => log(err.message));

function log(msg) { logEl.textContent = msg; }

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  document.getElementById('install').hidden = false;
});

document.getElementById('install').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  document.getElementById('install').hidden = true;
});

document.getElementById('ask').addEventListener('click', async () => {
  const perm = await Notification.requestPermission();
  log('Notification permission: ' + perm);
});

function randomItem() {
  const id = crypto.randomUUID();
  const kinds = ['Message', 'Order', 'Alert', 'Comment', 'Mention'];
  const k = kinds[Math.floor(Math.random() * kinds.length)];
  return {
    id,
    title: `${k} #${(Math.random()*1000|0)}`,
    line: `New ${k.toLowerCase()} at ${new Date().toLocaleTimeString()}`,
    url: '/inbox',
    ts: Date.now()
  };
}

async function sendSimulated(count) {
  const reg = await swReady;
  const items = Array.from({ length: count }, randomItem);
  reg.active?.postMessage({ type: 'SIMULATED_PUSH_BATCH', items });
  log(`Sent ${count} simulated item(s)`);
}

document.getElementById('one').addEventListener('click', () => sendSimulated(1));
document.getElementById('five').addEventListener('click', () => sendSimulated(5));

document.getElementById('clear').addEventListener('click', async () => {
  const reg = await swReady;
  const list = await reg.getNotifications({ tag: 'inbox' });
  list.forEach(n => n.close());
  log('Cleared summary notification');
});
