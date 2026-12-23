// Plan de estabilización desde el 8 de diciembre de 2026, con los saldos de la hoja de diciembre.
// Orden de prioridad: 1) préstamos y mínimos a tiempo (sin moratorios ni buró), 2) fondo de emergencia pequeño,
// 3) liquidar las deudas chicas para liberar mínimos, 4) lo que sobre, a la tarjeta más cara (BBVA Oro).
// Cada quincena dice lo disponible estimado y a qué va cada peso; si no alcanza, lo dice.
import { enRango, estadoFijo, mesDe, rangoMes, redondear, sumarDias } from './calc.js';

export const PLAN_INICIO = '2026-12-08';
export const FONDO = 'Fondo de emergencia';
export const META_FONDO = 5000;
// Deuda al 15 dic (respaldo de la app): 167,603.94, menos lo que va a deudas hasta el 30 de enero (sin intereses nuevos).
export const META = { fecha: '2027-01-31', deuda: 150000 };
export const TOPE_GASTOS_VARIOS = 1500; // por quincena

const ahorro = (monto = 500) => ({ fijo: FONDO, monto, nota: 'después de cubrir los mínimos' });

// Actualizado el 15 dic con el respaldo de la app: varios pagos de la segunda quincena ya se hicieron por adelantado.
// "desde" adelanta el inicio de una quincena para que cuenten esos pagos.
export const QUINCENAS = [
  {
    fecha: '2026-12-15',
    disponible: 8389.7,
    pagos: [
      { deuda: 'Mercado Libre', monto: 1261.84, nota: 'liquidar, vence 11 dic' },
      { deuda: 'TDC BBVA ORO', monto: 2849.04, nota: 'mínimo, vence 11 dic' },
      { deuda: 'TDC BRADESCAR', monto: 700, nota: 'mínimo, vence 14 dic' },
      { deuda: 'Préstamo DiDi', monto: 548.82, nota: 'vence 15 dic' },
      { deuda: 'Préstamo BBVA personal', monto: 1800 },
      { deuda: 'Préstamo Creditea', monto: 980 },
      ahorro(250),
    ],
  },
  {
    fecha: '2026-12-30',
    desde: '2026-12-15',
    disponible: 6835.09,
    nota: 'DIDI, Klar, INVEX y Creditea ya pagados por adelantado. Sale de los $26,050 por cobrar y el aguinaldo',
    pagos: [
      { deuda: 'TDC DIDI', monto: 700, nota: 'vence 18 dic' },
      { deuda: 'Préstamo Klar', monto: 1590.09, nota: 'vence 26 dic' },
      { deuda: 'TDC INVEX', monto: 500, nota: 'vence 28 dic' },
      { deuda: 'Préstamo Creditea', monto: 980 },
      { deuda: 'TDC NU', monto: 765, nota: 'mínimo, vence 28 dic' },
      { deuda: 'Préstamo BBVA personal', monto: 1800, nota: 'vence 30 dic' },
      ahorro(),
    ],
  },
  {
    fecha: '2027-01-02',
    disponible: 2059.61,
    nota: 'Del aguinaldo. Sobran unos $1,040: guárdalos para el 15 de enero, no los gastes',
    pagos: [
      { deuda: 'TDC BBVA AZUL', monto: 959.61, nota: 'mínimo, vence 2 ene' },
      { deuda: 'TDC KLAR', monto: 700, nota: 'mínimo, vence 4 ene' },
      { deuda: 'TDC PLATA', monto: 400, nota: 'mínimo, vence 6 ene' },
    ],
  },
  {
    fecha: '2027-01-15',
    disponible: 6248.74,
    nota: 'Incluye los $1,042 guardados de diciembre. Enero trae 5 viernes de Nina y Xavi',
    pagos: [
      { deuda: 'TDC BBVA ORO', monto: 2849.04, nota: 'mínimo, vence 11 ene' },
      { deuda: 'TDC BRADESCAR', monto: 700, nota: 'mínimo, vence 14 ene' },
      { deuda: 'Préstamo DiDi', monto: 548.82 },
      { deuda: 'Préstamo BBVA personal', monto: 1800 },
      { deuda: 'Préstamo Creditea', monto: 980 },
      { deuda: 'TDC DIDI', monto: 500, nota: 'vence 18 ene' },
      ahorro(),
    ],
  },
  {
    fecha: '2027-01-30',
    disponible: 5206.45,
    pagos: [
      { deuda: 'Préstamo Klar', monto: 1590.09, nota: 'vence 26 ene' },
      { deuda: 'TDC NU', monto: 765, nota: 'mínimo' },
      { deuda: 'TDC INVEX', monto: 495, nota: 'mínimo' },
      { deuda: 'Préstamo BBVA personal', monto: 1800 },
      { deuda: 'Préstamo Creditea', monto: 749.42, nota: 'último pago, queda liquidado' },
      ahorro(),
    ],
  },
];

export const REGLAS = [
  'Primero préstamos y mínimos, siempre a tiempo: un atraso cuesta moratorios y buró, y eso es peor que cualquier otra cosa.',
  'Cero compras con tarjeta: el 10 de diciembre hubo una comida de $550 con DIDI. Si no hay efectivo, no se compra.',
  'Gastos varios: máximo $1,500 por quincena (antes eran $3,000; con tus ingresos no alcanza para más).',
  'Aparta $500 cada quincena al fondo de emergencia hasta juntar $5,000, solo después de cubrir los mínimos.',
  'El aguinaldo ($4,500) cierra diciembre y paga AZUL, Klar y Plata a principios de enero; lo que sobre se guarda para el 15 de enero.',
  'Todo ingreso extra (comisiones del tío, cobros atrasados) va primero a Bradescar, luego a DIDI y luego a NU.',
  'Esta semana: llama a Banco Azteca para un convenio por los $30,000 y pregunta a BUAP cuándo vencen los $10,320.',
  'Cobra a todos tus clientes la primera semana del mes: tu plan depende de los $35,000 que esperas de ellos.',
];

export const SUPUESTOS = 'Al 15 dic: faltan por cobrar $26,050 de lo esperado en diciembre (sueldo $8,000 y clientes $18,050) más aguinaldo de $4,500; faltan $22,883 de pagos fijos de diciembre (incluye Rodolfo $3,000). Enero: ingresos de $51,000 sin comisiones variables, fijos de $36,087 (5 viernes), Rodolfo $1,500 y gastos varios $1,500 por quincena. Stori se paga con los $2,000 semanales de Nina.';

// Periodo de pagos fijos de una quincena: 1–15 o 16–fin de mes. Las quincenas intermedias (como la del 2 de enero)
// solo traen pagos de deudas, porque sus fijos ya están en la quincena del 15.
function periodoFijos(fecha) {
  const dia = Number(fecha.slice(8));
  if (dia !== 15 && dia < 28) return null;
  return quincenaDe(fecha);
}

// Pagos fijos (sin el fondo de ahorro, que va en la lista del plan) que caen en el periodo, con lo que falta de cada uno.
// Se calcula por mes, así un pago adelantado dentro del mes cubre la siguiente semana o el siguiente cobro.
export function fijosDeQuincena(fijos, movimientos, fecha) {
  const periodo = periodoFijos(fecha);
  if (!periodo) return [];
  const { desde: inicioMes, hasta: finMes } = rangoMes(mesDe(fecha));
  const lista = [];
  for (const f of fijos) {
    if (!f.activo || f.nombre === FONDO) continue;
    for (const o of estadoFijo(f, movimientos, inicioMes, finMes).ocurrencias) {
      if (!enRango(o.fecha, periodo.desde, periodo.hasta)) continue;
      lista.push({ nombre: f.nombre, fijoId: f.id, categoria: f.categoria, fecha: o.fecha, monto: f.monto, pagado: o.cubierto, falta: o.falta, cubierto: o.falta <= 0.5 });
    }
  }
  return lista.sort((x, y) => x.fecha.localeCompare(y.fecha) || x.nombre.localeCompare(y.nombre));
}

// Estado de cada pago del plan según lo que registraste. Los pagos a cada deuda (o al fondo) se reparten en orden:
// primero cubren la quincena más antigua que falte; lo que sobra pasa a la siguiente quincena de esa misma deuda,
// así un adelanto descuenta el plan que sigue. Un pago solo cuenta para quincenas cuya fecha límite (fecha + 5 días)
// ya incluye el día en que pagaste.
export function estadoPlan({ deudas, fijos = [], movimientos }) {
  const idDeuda = new Map(deudas.map((d) => [d.nombre, d.id]));
  const idFijo = new Map(fijos.map((f) => [f.nombre, f.id]));
  const bolsas = new Map(); // clave -> pagos [{ fecha, queda }] en orden de fecha
  const bolsa = (p) => {
    const id = p.fijo ? idFijo.get(p.fijo) : idDeuda.get(p.deuda);
    const clave = `${p.fijo ? 'f' : 'd'}${id}`;
    if (!bolsas.has(clave)) {
      const pagos = id == null ? [] : movimientos
        .filter((m) => m.fecha >= PLAN_INICIO && (p.fijo ? m.fijoId === id : m.tipo === 'pago_deuda' && m.deudaId === id))
        .sort((x, y) => x.fecha.localeCompare(y.fecha))
        .map((m) => ({ fecha: m.fecha, queda: m.monto }));
      bolsas.set(clave, pagos);
    }
    return bolsas.get(clave);
  };

  return QUINCENAS.map((q, i) => {
    const desde = q.desde || (i === 0 ? PLAN_INICIO : sumarDias(QUINCENAS[i - 1].fecha, 6));
    const hasta = sumarDias(q.fecha, 5);
    const pagos = q.pagos.map((p) => {
      let falta = p.monto;
      let adelantado = false;
      for (const pago of bolsa(p)) {
        if (falta <= 0.005) break;
        if (pago.fecha > hasta || pago.queda <= 0.005) continue;
        const usa = Math.min(pago.queda, falta);
        pago.queda -= usa;
        falta -= usa;
        if (pago.fecha < desde) adelantado = true;
      }
      const pagado = redondear(p.monto - Math.max(0, falta));
      return { ...p, nombre: p.deuda || p.fijo, deudaId: idDeuda.get(p.deuda), fijoId: idFijo.get(p.fijo), pagado, cubierto: pagado >= p.monto - 1, adelantado: adelantado && pagado > 0 };
    });
    const planeado = redondear(pagos.reduce((s, p) => s + p.monto, 0));
    const pagosFijos = fijosDeQuincena(fijos, movimientos, q.fecha);
    return {
      ...q,
      desde,
      hasta,
      pagos,
      planeado,
      faltante: redondear(Math.max(0, planeado - q.disponible)),
      pagado: redondear(pagos.reduce((s, p) => s + p.pagado, 0)),
      fijos: pagosFijos,
      fijosTotal: redondear(pagosFijos.reduce((s, f) => s + f.monto, 0)),
      fijosFalta: redondear(pagosFijos.reduce((s, f) => s + f.falta, 0)),
      completa: pagos.every((p) => p.cubierto) && pagosFijos.every((f) => f.cubierto),
    };
  });
}

// Lo juntado en el fondo de emergencia (todo lo registrado a ese pago fijo).
export function fondoAhorro({ fijos = [], movimientos }) {
  const f = fijos.find((x) => x.nombre === FONDO);
  const juntado = f ? redondear(movimientos.filter((m) => m.fijoId === f.id).reduce((s, m) => s + m.monto, 0)) : 0;
  return { juntado, meta: META_FONDO, falta: redondear(Math.max(0, META_FONDO - juntado)) };
}

// Quincena en curso (1–15 o 16–fin de mes) para el tope de gastos varios.
export function quincenaDe(fecha) {
  const [a, m, d] = fecha.split('-').map(Number);
  const mm = String(m).padStart(2, '0');
  const fin = new Date(a, m, 0).getDate();
  return d <= 15 ? { desde: `${a}-${mm}-01`, hasta: `${a}-${mm}-15` } : { desde: `${a}-${mm}-16`, hasta: `${a}-${mm}-${fin}` };
}

export function gastosVariosQuincena(movimientos, fecha) {
  const { desde, hasta } = quincenaDe(fecha);
  const gastado = redondear(
    movimientos.filter((m) => m.tipo === 'gasto' && !m.fijoId && enRango(m.fecha, desde, hasta)).reduce((s, m) => s + m.monto, 0),
  );
  return { desde, hasta, gastado, tope: TOPE_GASTOS_VARIOS, queda: redondear(TOPE_GASTOS_VARIOS - gastado) };
}
