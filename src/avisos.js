// Alarmas: qué avisar cada día y exportación a calendario (.ics). Sin base de datos ni navegador.
import { estadoPlan } from './plan.js';
import { estadoCliente, estadoDeuda, estadoFijo, fechaCorte, fechaCorta, fechasPagoDeuda, mesDe, moverMes, pesos, rangoMes, redondear, sumarDias } from './calc.js';

export const HORA_AVISO = 9; // 9:00 de la mañana
export const DIAS_ANTES_PAGO = 3;

// Fechas de pago de deudas, cortes de tarjetas y pagos fijos de los próximos `dias` días, con lo que falta.
export function eventos({ deudas, fijos, movimientos }, fechaHoy, dias = 92) {
  const hasta = sumarDias(fechaHoy, dias);
  const lista = [];
  for (const d of deudas) {
    if (!d.activa) continue;
    const e = estadoDeuda(d, movimientos, fechaHoy);
    if (e.saldo <= 0) continue;
    for (const fecha of fechasPagoDeuda(d, fechaHoy, hasta)) {
      // El ciclo actual usa lo que falta; los siguientes, el pago completo.
      const monto = fecha === e.proxima ? e.restante : e.objetivo;
      if (monto > 0) lista.push({ tipo: 'deuda', id: d.id, nombre: d.nombre, fecha, monto, minimo: e.minimo, actual: fecha === e.proxima });
      if (d.tipo === 'tarjeta') {
        const corte = fechaCorte(fecha, d.diaCorte);
        if (corte >= fechaHoy) lista.push({ tipo: 'corte', id: d.id, nombre: d.nombre, fecha: corte });
      }
    }
  }
  for (const f of fijos) {
    if (!f.activo) continue;
    let mes = mesDe(fechaHoy);
    while (rangoMes(mes).desde <= hasta) {
      const r = rangoMes(mes);
      for (const o of estadoFijo(f, movimientos, r.desde, r.hasta).ocurrencias) {
        if (o.falta > 0 && o.fecha >= fechaHoy && o.fecha <= hasta) lista.push({ tipo: 'fijo', id: f.id, nombre: f.nombre, fecha: o.fecha, monto: o.falta });
      }
      mes = moverMes(mes, 1);
    }
  }
  return lista.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.nombre.localeCompare(b.nombre));
}

// Notificaciones por día: { fecha, etiqueta, titulo, cuerpo }. La app la recalcula cada vez que cambian los datos,
// así un pago registrado borra sus avisos pendientes.
export function agenda(datos, fechaHoy, dias = 60) {
  const hasta = sumarDias(fechaHoy, dias);
  const avisos = [];
  const agregar = (fecha, etiqueta, titulo, cuerpo) => {
    if (fecha >= fechaHoy && fecha <= hasta) avisos.push({ fecha, etiqueta: `${etiqueta}-${fecha}`, titulo, cuerpo });
  };

  for (const e of eventos(datos, fechaHoy, dias + DIAS_ANTES_PAGO + 1)) {
    const clave = `${e.tipo}-${e.id}-${e.fecha}`;
    if (e.tipo === 'corte') {
      agregar(e.fecha, clave, `Hoy corta ${e.nombre}`, 'Captura el saldo, el pago mínimo y el pago para no generar intereses.');
    } else if (e.tipo === 'deuda') {
      const minimo = e.minimo > 0 && e.minimo < e.monto ? ` · mínimo ${pesos(e.minimo)}` : '';
      agregar(sumarDias(e.fecha, -DIAS_ANTES_PAGO), `${clave}-antes`, `${e.nombre} vence el ${fechaCorta(e.fecha)}`, `Faltan ${pesos(e.monto)} para no generar intereses${minimo}.`);
      agregar(e.fecha, `${clave}-hoy`, `Hoy vence ${e.nombre}`, `Faltan ${pesos(e.monto)}${minimo}.`);
      if (e.actual) agregar(sumarDias(e.fecha, 1), `${clave}-vencido`, `${e.nombre} venció ayer`, `Si ya pagaste, regístralo en la app. Faltaban ${pesos(e.monto)}.`);
    } else {
      agregar(e.fecha, clave, `Hoy toca ${e.nombre}`, `${pesos(e.monto)}`);
    }
  }

  // Vencidos que ya existen hoy (pago anterior sin el mínimo cubierto).
  for (const d of datos.deudas) {
    if (!d.activa) continue;
    const e = estadoDeuda(d, datos.movimientos, fechaHoy);
    if (e.nivel === 'vencido') agregar(fechaHoy, `vencido-${d.id}-${e.anterior}`, `${d.nombre} está vencida`, `Venció el ${fechaCorta(e.anterior)} sin cubrir el mínimo de ${pesos(e.minimo)}.`);
  }

  // Cobros pendientes: el último día del mes actual.
  const { desde, hasta: finMes } = rangoMes(mesDe(fechaHoy));
  const pendientes = datos.clientes
    .filter((c) => c.activo && c.esperado > 0)
    .map((c) => ({ c, e: estadoCliente(c, datos.movimientos, desde, finMes) }))
    .filter(({ e }) => e.porRecibir > 0);
  if (pendientes.length) {
    const total = redondear(pendientes.reduce((s, { e }) => s + e.porRecibir, 0));
    const nombres = pendientes.slice(0, 3).map(({ c }) => c.nombre).join(', ');
    agregar(finMes, `cobros-${finMes}`, `Te faltan ${pesos(total)} por cobrar`, `${pendientes.length} clientes: ${nombres}${pendientes.length > 3 ? '…' : ''}.`);
  }

  // Plan de pagos: un día antes y el mismo día de cada quincena, con lo que falta pagar.
  for (const q of estadoPlan(datos)) {
    const pendientes = q.pagos.filter((p) => !p.cubierto);
    if (!pendientes.length) continue;
    const total = redondear(pendientes.reduce((s, p) => s + p.monto - p.pagado, 0));
    const lista = pendientes.map((p) => `${p.nombre} ${pesos(p.monto - p.pagado)}`).join(', ');
    const fijos = q.fijosFalta > 0 ? ` Además, pagos fijos por ${pesos(q.fijosFalta)}.` : '';
    const extra = fijos + (q.faltante > 0 ? ` Ojo: faltan ${pesos(q.faltante)} que deben salir de ingresos extra.` : '');
    agregar(sumarDias(q.fecha, -1), `plan-${q.fecha}-antes`, `Mañana toca el plan: ${pesos(total)}`, `${lista}.${extra}`);
    agregar(q.fecha, `plan-${q.fecha}-hoy`, `Plan de pagos de hoy: ${pesos(total)}`, `${lista}.${extra}`);
  }

  // Resumen cada domingo de lo que vence en la semana que entra.
  const todos = eventos(datos, fechaHoy, dias + 8).filter((e) => e.tipo !== 'corte');
  for (let f = fechaHoy; f <= hasta; f = sumarDias(f, 1)) {
    if (new Date(`${f}T12:00:00`).getDay() !== 0) continue;
    const semana = todos.filter((e) => e.fecha > f && e.fecha <= sumarDias(f, 7));
    if (!semana.length) continue;
    const total = redondear(semana.reduce((s, e) => s + e.monto, 0));
    agregar(f, `semana-${f}`, `Esta semana: ${semana.length} pagos por ${pesos(total)}`, semana.slice(0, 4).map((e) => e.nombre).join(', ') + (semana.length > 4 ? '…' : ''));
  }

  return avisos.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

// ---------- Calendario (.ics) ----------
const escapar = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const sinGuiones = (f) => f.replaceAll('-', '');

function alarma(minutosAntesDeMedianoche, texto) {
  // Para eventos de todo el día el disparador es relativo a las 00:00 del día del evento.
  const signo = minutosAntesDeMedianoche >= 0 ? '-' : '';
  const m = Math.abs(minutosAntesDeMedianoche);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  return ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapar(texto)}`, `TRIGGER:${signo}P${d ? `${d}D` : ''}T${h}H`, 'END:VALARM'];
}

export function generarICS(datos, fechaHoy, dias = 92) {
  const ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lineas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Finanzas Alejandro//ES', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Mis finanzas'];
  for (const e of eventos(datos, fechaHoy, dias)) {
    const titulo = e.tipo === 'corte' ? `Corte ${e.nombre}` : e.tipo === 'deuda' ? `Pagar ${e.nombre} ${pesos(e.monto)}` : `${e.nombre} ${pesos(e.monto)}`;
    const detalle = e.tipo === 'corte' ? 'Captura saldo, mínimo y pago sin intereses en la app.' : e.minimo ? `Mínimo ${pesos(e.minimo)}` : '';
    lineas.push(
      'BEGIN:VEVENT',
      `UID:${e.tipo}-${e.id}-${e.fecha}@finanzas-alejandro`,
      `DTSTAMP:${ahora}`,
      `DTSTART;VALUE=DATE:${sinGuiones(e.fecha)}`,
      `DTEND;VALUE=DATE:${sinGuiones(sumarDias(e.fecha, 1))}`,
      `SUMMARY:${escapar(titulo)}`,
      ...(detalle ? [`DESCRIPTION:${escapar(detalle)}`] : []),
      'TRANSP:TRANSPARENT',
      ...alarma(-HORA_AVISO * 60, titulo),
      ...(e.tipo === 'deuda' ? alarma(DIAS_ANTES_PAGO * 1440 - HORA_AVISO * 60, `En ${DIAS_ANTES_PAGO} días: ${titulo}`) : []),
      'END:VEVENT',
    );
  }
  lineas.push('END:VCALENDAR');
  return lineas.join('\r\n') + '\r\n';
}
