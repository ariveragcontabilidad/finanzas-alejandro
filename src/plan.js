// Plan de estabilización desde el 8 de diciembre de 2026, con los saldos de la hoja de diciembre.
// Orden de prioridad: 1) préstamos y mínimos a tiempo (sin moratorios ni buró), 2) fondo de emergencia pequeño,
// 3) liquidar las deudas chicas para liberar mínimos, 4) lo que sobre, a la tarjeta más cara (BBVA Oro).
// Cada quincena dice lo disponible estimado y a qué va cada peso; si no alcanza, lo dice.
import { enRango, redondear, sumarDias } from './calc.js';

export const PLAN_INICIO = '2026-12-08';
export const FONDO = 'Fondo de emergencia';
export const META_FONDO = 5000;
// Deuda de 178,181.70 al 1 de diciembre menos lo que va a capital en el plan (sin contar intereses nuevos).
export const META = { fecha: '2027-01-31', deuda: 145000 };
export const TOPE_GASTOS_VARIOS = 1500; // por quincena

const ahorro = { fijo: FONDO, monto: 500, nota: 'después de cubrir los mínimos' };

export const QUINCENAS = [
  {
    fecha: '2026-12-15',
    disponible: 8390.66,
    pagos: [
      { deuda: 'Mercado Libre', monto: 1261.84, nota: 'liquidar, vence 11 dic' },
      { deuda: 'Préstamo DiDi', monto: 548.82, nota: 'vence 15 dic' },
      { deuda: 'Préstamo BBVA personal', monto: 1800 },
      { deuda: 'Préstamo Creditea', monto: 980 },
      { deuda: 'TDC BRADESCAR', monto: 3300, nota: 'abono fuerte, vence 14 dic' },
      ahorro,
    ],
  },
  {
    fecha: '2026-12-30',
    disponible: 9572.24,
    pagos: [
      { deuda: 'TDC DIDI', monto: 500, nota: 'vence 18 dic' },
      { deuda: 'Préstamo Klar', monto: 1590.09, nota: 'vence 26 dic' },
      { deuda: 'TDC BBVA ORO', monto: 2849.04, nota: 'mínimo, vence 28 dic' },
      { deuda: 'TDC NU', monto: 765, nota: 'mínimo, vence 28 dic' },
      { deuda: 'TDC INVEX', monto: 495, nota: 'mínimo, vence 28 dic' },
      { deuda: 'Préstamo BBVA personal', monto: 1800 },
      { deuda: 'Préstamo Creditea', monto: 980 },
      ahorro,
    ],
  },
  {
    fecha: '2027-01-02',
    disponible: 4023.87,
    nota: 'Sale del aguinaldo o del primer cobro de enero',
    pagos: [
      { deuda: 'TDC STORI', monto: 1925.66, nota: 'liquidar' },
      { deuda: 'TDC BBVA AZUL', monto: 998.21, nota: 'mínimo' },
      { deuda: 'TDC KLAR', monto: 700, nota: 'mínimo, confirmar fecha' },
      { deuda: 'TDC PLATA', monto: 400, nota: 'mínimo, vence 6 ene' },
    ],
  },
  {
    fecha: '2027-01-15',
    disponible: 3194.52,
    nota: 'Enero trae 5 viernes de Nina y Xavi',
    pagos: [
      { deuda: 'Préstamo DiDi', monto: 548.82 },
      { deuda: 'Préstamo BBVA personal', monto: 1800 },
      { deuda: 'Préstamo Creditea', monto: 980 },
      { deuda: 'TDC BRADESCAR', monto: 672.62, nota: 'liquidar' },
      { deuda: 'TDC DIDI', monto: 500, nota: 'vence 18 ene' },
      ahorro,
    ],
  },
  {
    fecha: '2027-01-30',
    disponible: 3194.51,
    pagos: [
      { deuda: 'Préstamo Klar', monto: 1590.09 },
      { deuda: 'TDC BBVA ORO', monto: 2849.04, nota: 'mínimo' },
      { deuda: 'TDC NU', monto: 765, nota: 'mínimo' },
      { deuda: 'TDC INVEX', monto: 495, nota: 'mínimo' },
      { deuda: 'Préstamo BBVA personal', monto: 1800 },
      { deuda: 'Préstamo Creditea', monto: 980 },
      ahorro,
    ],
  },
];

export const REGLAS = [
  'Primero préstamos y mínimos, siempre a tiempo: un atraso cuesta moratorios y buró, y eso es peor que cualquier otra cosa.',
  'Cero compras con tarjeta: Plata, NU, Klar y Stori subieron desde octubre. Corta o guarda las tarjetas.',
  'Gastos varios: máximo $1,500 por quincena (antes eran $3,000; con tus ingresos no alcanza para más).',
  'Aparta $500 cada quincena al fondo de emergencia hasta juntar $5,000, solo después de cubrir los mínimos.',
  'Todo ingreso extra (aguinaldo, comisiones del tío, cobros atrasados) cubre primero el faltante de enero y luego va a DIDI y NU.',
  'Esta semana: llama a Banco Azteca para un convenio por los $30,000 y pregunta a BUAP cuándo vencen los $10,320.',
  'Cobra a todos tus clientes la primera semana del mes: tu plan depende de los $35,000 que esperas de ellos.',
];

export const SUPUESTOS = 'Ingresos de $51,000 al mes (sueldo $16,000 y clientes $35,000, sin comisiones del tío), pagos fijos de $32,287 al mes ($36,087 en enero por los 5 viernes), Rodolfo $1,500 al mes y gastos varios $1,500 por quincena.';

// Estado de cada pago del plan según lo que registraste: cuenta lo pagado a esa deuda (o al fondo) desde la quincena
// anterior hasta 5 días después de la fecha. Si en la misma quincena hay dos pagos a lo mismo, se cubren en orden.
export function estadoPlan({ deudas, fijos = [], movimientos }) {
  const idDeuda = new Map(deudas.map((d) => [d.nombre, d.id]));
  const idFijo = new Map(fijos.map((f) => [f.nombre, f.id]));
  return QUINCENAS.map((q, i) => {
    const desde = i === 0 ? PLAN_INICIO : sumarDias(QUINCENAS[i - 1].fecha, 6);
    const hasta = sumarDias(q.fecha, 5);
    const disponiblePor = new Map();
    const pagos = q.pagos.map((p) => {
      const clave = p.fijo ? `f${idFijo.get(p.fijo)}` : `d${idDeuda.get(p.deuda)}`;
      const id = p.fijo ? idFijo.get(p.fijo) : idDeuda.get(p.deuda);
      const coincide = (m) => id != null && (p.fijo ? m.fijoId === id : m.tipo === 'pago_deuda' && m.deudaId === id);
      if (!disponiblePor.has(clave)) {
        disponiblePor.set(clave, movimientos.filter((m) => coincide(m) && enRango(m.fecha, desde, hasta)).reduce((s, m) => s + m.monto, 0));
      }
      const pagado = redondear(Math.min(p.monto, disponiblePor.get(clave)));
      disponiblePor.set(clave, disponiblePor.get(clave) - pagado);
      return { ...p, nombre: p.deuda || p.fijo, deudaId: idDeuda.get(p.deuda), fijoId: idFijo.get(p.fijo), pagado, cubierto: pagado >= p.monto - 1 };
    });
    const planeado = redondear(pagos.reduce((s, p) => s + p.monto, 0));
    return {
      ...q,
      desde,
      hasta,
      pagos,
      planeado,
      faltante: redondear(Math.max(0, planeado - q.disponible)),
      pagado: redondear(pagos.reduce((s, p) => s + p.pagado, 0)),
      completa: pagos.every((p) => p.cubierto),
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
