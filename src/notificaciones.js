// Notificaciones del celular. La app guarda la agenda de avisos en la caché y el service worker
// la revisa al abrir la app y, en Chrome para Android con la app instalada, una o dos veces al día aunque esté cerrada.
export const CACHE_AVISOS = 'finanzas-avisos';
export const URL_AGENDA = './avisos/agenda.json';

export function soportado() {
  return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && 'caches' in window;
}

export function permiso() {
  return soportado() ? Notification.permission : 'no-soportado';
}

export async function guardarAgenda(lista) {
  if (!soportado()) return;
  try {
    const cache = await caches.open(CACHE_AVISOS);
    await cache.put(URL_AGENDA, new Response(JSON.stringify(lista), { headers: { 'Content-Type': 'application/json' } }));
    revisar();
  } catch {
    // Sin caché (vista previa o navegador sin soporte): la pantalla de Inicio sigue mostrando los avisos.
  }
}

export async function revisar() {
  if (permiso() !== 'granted') return;
  const reg = await navigator.serviceWorker.getRegistration();
  reg?.active?.postMessage({ tipo: 'revisar-avisos' });
}

export async function activar() {
  if (!soportado()) return { ok: false, mensaje: 'Este navegador no permite notificaciones. Instala la app desde Chrome.' };
  if (!(await navigator.serviceWorker.getRegistration().catch(() => null))) {
    return { ok: false, mensaje: 'Los avisos funcionan en la app instalada; en esta vista previa no están disponibles.' };
  }
  const resultado = await Notification.requestPermission();
  if (resultado !== 'granted') return { ok: false, mensaje: 'No diste permiso. Puedes activarlo en Ajustes de Chrome → Notificaciones.' };
  const reg = await navigator.serviceWorker.ready;
  let diaria = false;
  if ('periodicSync' in reg) {
    try {
      await reg.periodicSync.register('avisos', { minInterval: 12 * 60 * 60 * 1000 });
      diaria = true;
    } catch {
      diaria = false;
    }
  }
  await revisar();
  return {
    ok: true,
    diaria,
    mensaje: diaria
      ? 'Listo. Te avisaremos aunque la app esté cerrada.'
      : 'Listo. Los avisos llegan al abrir la app; para recibirlos con la app cerrada, instálala y agrega las fechas a tu calendario.',
  };
}

export async function probar() {
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification('Así se verán tus avisos', { body: 'Hoy vence TDC NU · faltan $2,259.18', icon: './icono-192.png', tag: 'prueba' });
}
