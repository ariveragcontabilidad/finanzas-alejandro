import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consejosDeHoy, entradasPorOrigen, posiblesDuplicados, salidasPorCategoria, ultimosMeses } from '../src/tablero.js';

const movs = [
  { tipo: 'ingreso', clienteId: 1, fecha: '2026-12-11', monto: 4000 },
  { tipo: 'ingreso', clienteId: 2, fecha: '2026-12-11', monto: 941.73 },
  { tipo: 'gasto', fijoId: 1, categoria: 'Personas', fecha: '2026-12-12', monto: 2000 },
  { tipo: 'gasto', categoria: 'Comida', fecha: '2026-12-11', monto: 353.1 },
  { tipo: 'gasto', categoria: 'Comida', fecha: '2026-12-15', monto: 353.1 },
  { tipo: 'gasto', categoria: 'Comida', deudaId: 11, fecha: '2026-12-10', monto: 550 },
  { tipo: 'pago_deuda', deudaId: 7, fecha: '2026-12-09', monto: 2849.04 },
];
const clientes = [{ id: 1, nombre: 'Sueldo', grupo: 'sueldo', esperado: 16000, activo: true }, { id: 2, nombre: 'Max Torres', grupo: 'alejandro', esperado: 0, activo: true }];

test('salidas por categoría, sin contar compras con tarjeta', () => {
  const s = salidasPorCategoria(movs, '2026-12-01', '2026-12-31');
  assert.equal(s.total, 5555.24);
  assert.deepEqual(s.filas.map((f) => f.nombre), ['Tarjetas y préstamos', 'Personas', 'Comida']);
});

test('entradas por origen', () => {
  const e = entradasPorOrigen(movs, clientes, '2026-12-01', '2026-12-31');
  assert.deepEqual(e.filas.map((f) => [f.nombre, f.monto]), [['Sueldo', 4000], ['Comisiones variables', 941.73]]);
});

test('detecta un gasto registrado dos veces', () => {
  assert.equal(posiblesDuplicados(movs, '2026-12-01', '2026-12-31').length, 1);
});

test('últimos meses: diferencia por mes', () => {
  const m = ultimosMeses(movs, { anio: 2026, mes: 11 }, 3);
  assert.equal(m.at(-1).diferencia, redondear(4941.73 - 5555.24));
});

test('consejos: compra con tarjeta, duplicado y consejo del día', () => {
  const datos = { movimientos: movs, deudas: [{ id: 11, nombre: 'TDC DIDI', activa: false }], fijos: [], clientes };
  const c = consejosDeHoy(datos, '2026-12-15');
  const titulos = c.map((x) => x.titulo).join(' | ');
  assert.match(titulos, /compraste \$550\.00 con tarjeta/);
  assert.match(titulos, /dos veces/);
  assert.equal(c.at(-1).titulo, 'Consejo del día');
});

function redondear(n) { return Math.round(n * 100) / 100; }
