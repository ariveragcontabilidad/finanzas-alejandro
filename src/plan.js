// Plan de estabilización desde el 8 de diciembre de 2026, con los saldos de la hoja de diciembre.
// Orden de prioridad: 1) préstamos y mínimos a tiempo (sin moratorios ni buró), 2) fondo de emergencia pequeño,
// 3) liquidar las deudas chicas para liberar mínimos, 4) lo que sobre, a la tarjeta más cara (BBVA Oro).
// Cada quincena dice lo disponible estimado y a qué va cada peso; si no alcanza, lo dice.
import { enRango, redondear, sumarDias } from './calc.js';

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

// Estado de cada pago del plan según lo que registraste: cuenta lo pagado a esa deuda (o al fondo) desde la quincena
// anterior hasta 5 días después de la fecha. Si en la misma quincena hay dos pagos a lo mismo, se cubren en orden.
export function estadoPlan({ deudas, fijos = [], movimientos }) {
  const idDeuda = new Map(deudas.map((d) => [d.nombre, d.id]));
  const idFijo = new Map(fijos.map((f) => [f.nombre, f.id]));
  return QUINCENAS.map((q, i) => {
    const desde = q.desde || (i === 0 ? PLAN_INICIO : sumarDias(QUINCENAS[i - 1].fecha, 6));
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
