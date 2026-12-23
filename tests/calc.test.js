import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estadoCliente, estadoDeuda, estadoFijo, fechaCorte, ocurrenciasFijo, proximosPagos, redondear, resumenMes } from '../src/calc.js';

test('pago semanal cuenta las semanas reales del mes', () => {
  const viernes = { frecuencia: 'semanal', dia: 5 };
  assert.deepEqual(ocurrenciasFijo(viernes, '2026-10-01', '2026-10-31'), ['2026-10-02', '2026-10-09', '2026-10-16', '2026-10-23', '2026-10-30']);
  assert.equal(ocurrenciasFijo(viernes, '2026-11-01', '2026-11-30').length, 4);
});

test('quincenal y mensual se recortan al fin de mes', () => {
  assert.deepEqual(ocurrenciasFijo({ frecuencia: 'quincenal', dia: 15 }, '2026-02-01', '2026-02-28'), ['2026-02-15', '2026-02-28']);
  assert.deepEqual(ocurrenciasFijo({ frecuencia: 'mensual', dia: 31 }, '2026-11-01', '2026-11-30'), ['2026-11-30']);
});

test('bimestral cae solo en meses alternos', () => {
  const luz = { frecuencia: 'bimestral', dia: 10, mesInicio: 0 };
  assert.equal(ocurrenciasFijo(luz, '2026-01-01', '2026-12-31').length, 6);
  assert.deepEqual(ocurrenciasFijo(luz, '2026-10-01', '2026-10-31'), []);
  assert.deepEqual(ocurrenciasFijo(luz, '2026-11-01', '2026-11-30'), ['2026-11-10']);
});

test('pagos parciales de un fijo se acumulan', () => {
  const nina = { id: 1, monto: 2000, frecuencia: 'semanal', dia: 5 };
  const movs = [{ fijoId: 1, fecha: '2026-10-01', monto: 6000 }, { fijoId: 1, fecha: '2026-10-20', monto: 1000 }];
  const e = estadoFijo(nina, movs, '2026-10-01', '2026-10-31');
  assert.equal(e.programado, 10000);
  assert.equal(e.pagado, 7000);
  assert.equal(e.restante, 3000);
  assert.deepEqual(e.ocurrencias.map((o) => o.falta), [0, 0, 0, 1000, 2000]);
});

test('tarjeta: compras suben el saldo, pagos lo bajan, y lo anterior al saldo inicial no cuenta', () => {
  const nu = { id: 7, tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 28, saldoInicial: 3902.81, fechaSaldo: '2026-10-27', minimo: 765, pagoSinIntereses: 3259.18 };
  const movs = [
    { deudaId: 7, tipo: 'pago_deuda', fecha: '2026-10-01', monto: 1000 },
    { deudaId: 7, tipo: 'gasto', fecha: '2026-10-27', monto: 485 },
    { deudaId: 7, tipo: 'pago_deuda', fecha: '2026-10-27', monto: 500 },
  ];
  const e = estadoDeuda(nu, movs, '2026-10-27');
  assert.equal(e.saldo, 3887.81);
  assert.equal(e.proxima, '2026-10-28');
  assert.equal(e.corte, '2026-10-21');
  assert.equal(e.pagadoCiclo, 1500);
  assert.equal(e.nivel, 'parcial');
  assert.equal(e.restante, 1759.18);
});

test('corte una semana antes del pago', () => {
  assert.equal(fechaCorte('2026-11-04'), '2026-10-28');
});

test('corte con el día de la tarjeta: mismo mes o el anterior', () => {
  assert.equal(fechaCorte('2026-12-28', 18), '2026-12-18');
  assert.equal(fechaCorte('2027-01-06', 7), '2026-12-07');
  assert.equal(fechaCorte('2027-01-02', 12), '2026-12-12');
});

test('saldos de diciembre: deuda total sin pagos fijos', async () => {
  const { DEUDAS_DIC, PAGADO_DIC } = await import('../src/diciembre.js');
  assert.equal(redondear(DEUDAS_DIC.reduce((s, d) => s + d.saldoInicial, 0)), 178181.7);
  assert.equal(PAGADO_DIC.reduce((s, p) => s + p.monto, 0), 7750);
});

test('vencido si pasó la fecha sin cubrir el mínimo; si lo cubrió, empieza ciclo nuevo', () => {
  const t = { id: 1, tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 12, saldoInicial: 5000, fechaSaldo: '2026-10-27', minimo: 500, pagoSinIntereses: 5000 };
  assert.equal(estadoDeuda(t, [], '2026-11-14').nivel, 'vencido');
  assert.equal(estadoDeuda(t, [{ deudaId: 1, tipo: 'pago_deuda', fecha: '2026-11-10', monto: 500 }], '2026-11-14').nivel, 'pendiente');
});

test('cobro mayor a lo esperado queda como anticipo', () => {
  const e = estadoCliente({ id: 3, esperado: 600 }, [{ tipo: 'ingreso', clienteId: 3, fecha: '2026-10-01', monto: 1200 }], '2026-10-01', '2026-10-31');
  assert.equal(e.porRecibir, 0);
  assert.equal(e.anticipo, 600);
});

test('pagos a deudas se separan de los gastos', () => {
  const r = resumenMes(
    [
      { tipo: 'ingreso', fecha: '2026-10-02', monto: 1000 },
      { tipo: 'gasto', fecha: '2026-10-03', monto: 300 },
      { tipo: 'pago_deuda', fecha: '2026-10-04', monto: 200 },
    ],
    '2026-10-01',
    '2026-10-31',
  );
  assert.deepEqual(r, { ingresos: 1000, gastos: 300, pagosDeuda: 200, balance: 500 });
});

test('próximos pagos incluye deudas, fijos y cortes', () => {
  const datos = {
    deudas: [{ id: 1, nombre: 'KLAR', activa: true, tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 4, saldoInicial: 4392.24, fechaSaldo: '2026-10-27', minimo: 700, pagoSinIntereses: 4392.24 }],
    fijos: [{ id: 2, nombre: 'Semana Nina', activo: true, monto: 2000, frecuencia: 'semanal', dia: 5 }],
    movimientos: [],
  };
  const avisos = proximosPagos(datos, '2026-10-27', 8);
  assert.deepEqual(avisos.map((a) => `${a.tipo}:${a.fecha}`), ['fijo:2026-10-23', 'corte:2026-10-28', 'fijo:2026-10-30', 'deuda:2026-11-04']);
});

import { agenda, eventos, generarICS } from '../src/avisos.js';

const DATOS = {
  deudas: [{ id: 1, nombre: 'TDC KLAR', activa: true, tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 4, saldoInicial: 4392.24, fechaSaldo: '2026-10-26', minimo: 700, pagoSinIntereses: 4392.24 }],
  fijos: [{ id: 2, nombre: 'Luz', activo: true, monto: 3600, frecuencia: 'mensual', dia: 15 }],
  clientes: [{ id: 3, nombre: 'Gaia', activo: true, esperado: 4000 }],
  movimientos: [],
};

test('agenda: corte, 3 días antes, día de pago, vencido, fijo, cobros y domingo', () => {
  const a = agenda(DATOS, '2026-10-27', 20);
  const resumen = a.map((x) => `${x.fecha} ${x.titulo}`);
  assert.ok(resumen.includes('2026-10-28 Hoy corta TDC KLAR'));
  assert.ok(resumen.includes('2026-11-01 TDC KLAR vence el 4 nov'));
  assert.ok(resumen.includes('2026-11-04 Hoy vence TDC KLAR'));
  assert.ok(resumen.includes('2026-11-05 TDC KLAR venció ayer'));
  assert.ok(resumen.includes('2026-11-15 Hoy toca Luz'));
  assert.ok(resumen.some((r) => r.startsWith('2026-10-31 Te faltan')));
  assert.ok(resumen.some((r) => r.startsWith('2026-11-01 Esta semana: 1 pagos')));
});

test('un pago registrado quita sus avisos del ciclo', () => {
  const pagado = { ...DATOS, movimientos: [{ deudaId: 1, tipo: 'pago_deuda', fecha: '2026-10-27', monto: 4392.24 }] };
  const a = agenda(pagado, '2026-10-27', 10);
  assert.ok(!a.some((x) => x.titulo.includes('KLAR')));
  assert.equal(eventos(pagado, '2026-10-27', 10).length, 0);
});

test('ics con alarmas a las 9:00 y 3 días antes', () => {
  const ics = generarICS(DATOS, '2026-10-27', 10);
  assert.match(ics, /DTSTART;VALUE=DATE:20261104/);
  assert.match(ics, /TRIGGER:PT9H/);
  assert.match(ics, /TRIGGER:-P2DT15H/);
  assert.match(ics, /SUMMARY:Pagar TDC KLAR \$4\\,392\.24/);
});

import { MOVIMIENTOS_SEPTIEMBRE } from '../src/septiembre.js';
import { CLIENTES, DEUDAS, FIJOS } from '../src/seed.js';

test('septiembre cuadra con el Excel: recibido 80,224.26, pagado 85,135.73', () => {
  const r = resumenMes(MOVIMIENTOS_SEPTIEMBRE, '2026-09-01', '2026-09-30');
  assert.equal(r.ingresos, 80224.26);
  assert.equal(redondear(r.gastos + r.pagosDeuda), 85135.73);
  assert.equal(r.balance, -4911.47);
  assert.equal(MOVIMIENTOS_SEPTIEMBRE.filter((m) => m.tipo === 'gasto' && !m.fijo).reduce((s, m) => s + m.monto, 0).toFixed(2), '23268.38');
});

test('octubre cuadra con el esquema del 28 oct: recibido 33,450, pagado 33,924.34, deuda 183,493.53', () => {
  const recibido = CLIENTES.reduce((s, c) => s + (c.recibidoOct || 0), 0);
  const pagado = [...FIJOS, ...DEUDAS].reduce((s, x) => s + (x.pagadoOct || 0), 0);
  assert.equal(redondear(recibido), 33450);
  assert.equal(redondear(pagado), 33924.34);
  assert.equal(redondear(DEUDAS.reduce((s, d) => s + d.saldoInicial, 0)), 183493.53);
});

import { estadoPlan, fondoAhorro, gastosVariosQuincena, QUINCENAS } from '../src/plan.js';

test('diciembre alcanza; enero dice cuánto falta', () => {
  const qs = estadoPlan({ deudas: [], movimientos: [] });
  assert.deepEqual(qs.map((q) => q.faltante), [0, 0, 0, 1629.12, 693.06]);
});

test('el plan se palomea con los pagos registrados, en orden por deuda', () => {
  const deudas = [{ id: 1, nombre: 'Mercado Libre' }, { id: 2, nombre: 'TDC BRADESCAR' }, { id: 3, nombre: 'Préstamo BBVA personal' }];
  const movimientos = [
    { tipo: 'pago_deuda', deudaId: 1, fecha: '2026-12-11', monto: 1261.84 },
    { tipo: 'pago_deuda', deudaId: 2, fecha: '2026-12-14', monto: 1000 },
    { tipo: 'pago_deuda', deudaId: 3, fecha: '2026-12-01', monto: 1800 },
  ];
  const [q1] = estadoPlan({ deudas, movimientos });
  assert.deepEqual(q1.pagos.map((p) => [p.nombre, p.cubierto, p.pagado]), [
    ['Mercado Libre', true, 1261.84],
    ['TDC BBVA ORO', false, 0],
    ['TDC BRADESCAR', true, 700],
    ['Préstamo DiDi', false, 0],
    ['Préstamo BBVA personal', false, 0],
    ['Préstamo Creditea', false, 0],
    ['Fondo de emergencia', false, 0],
  ]);
  assert.equal(q1.completa, false);
});

test('el fondo de emergencia suma lo apartado', () => {
  const f = fondoAhorro({ fijos: [{ id: 9, nombre: 'Fondo de emergencia' }], movimientos: [{ fijoId: 9, monto: 500 }, { fijoId: 9, monto: 500 }] });
  assert.deepEqual(f, { juntado: 1000, meta: 5000, falta: 4000 });
});

test('tope de gastos varios por quincena (sin contar pagos fijos)', () => {
  const g = gastosVariosQuincena(
    [
      { tipo: 'gasto', fecha: '2026-11-03', monto: 2500 },
      { tipo: 'gasto', fecha: '2026-11-04', monto: 900 },
      { tipo: 'gasto', fijoId: 4, fecha: '2026-11-05', monto: 2000 },
      { tipo: 'gasto', fecha: '2026-11-16', monto: 100 },
    ],
    '2026-11-10',
  );
  assert.deepEqual(g, { desde: '2026-11-01', hasta: '2026-11-15', gastado: 3400, tope: 1500, queda: -1900 });
});

test('la agenda recuerda el plan un día antes y el mismo día', () => {
  const datos = { deudas: [{ id: 1, nombre: 'Mercado Libre', activa: false }], fijos: [], clientes: [], movimientos: [] };
  const a = agenda(datos, '2026-12-08', 8).filter((x) => x.etiqueta.startsWith('plan-'));
  assert.deepEqual(a.map((x) => `${x.fecha} ${x.titulo}`), ['2026-12-14 Mañana toca el plan: $8,389.70', '2026-12-15 Plan de pagos de hoy: $8,389.70']);
});

test('un adelanto cubre la siguiente quincena de la misma deuda', () => {
  const deudas = [{ id: 13, nombre: 'Préstamo Creditea' }];
  const movimientos = [
    { tipo: 'pago_deuda', deudaId: 13, fecha: '2026-12-09', monto: 980 },
    { tipo: 'pago_deuda', deudaId: 13, fecha: '2026-12-09', monto: 980 },
  ];
  const qs = estadoPlan({ deudas, movimientos });
  const creditea = (q) => q.pagos.find((p) => p.nombre === 'Préstamo Creditea');
  assert.equal(creditea(qs[0]).cubierto, true);
  assert.equal(creditea(qs[1]).cubierto, true);
  assert.equal(creditea(qs[1]).adelantado, true);
  assert.equal(creditea(qs[3]).pagado, 0);
});

test('la quincena trae sus pagos fijos y se palomean al pagarlos', () => {
  const fijos = [{ id: 1, nombre: 'Semana Nina', monto: 2000, frecuencia: 'semanal', dia: 5, activo: true }, { id: 5, nombre: 'Luz', monto: 3600, frecuencia: 'mensual', dia: 1, activo: true }];
  const movimientos = ['2026-12-04', '2026-12-11', '2026-12-17'].map((fecha) => ({ tipo: 'gasto', fijoId: 1, fecha, monto: 2000 }));
  const qs = estadoPlan({ deudas: [], fijos, movimientos });
  assert.deepEqual(qs[1].fijos.map((f) => [f.nombre, f.fecha, f.cubierto]), [['Semana Nina', '2026-12-18', true], ['Semana Nina', '2026-12-25', false]]);
  assert.equal(qs[1].fijosFalta, 2000);
  assert.equal(qs[2].fijos.length, 0);
  assert.deepEqual(qs[3].fijos.map((f) => f.fecha), ['2027-01-01', '2027-01-01', '2027-01-08', '2027-01-15']);
});
