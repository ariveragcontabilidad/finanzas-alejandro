import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interpretar, numerosEnCifras, normalizar } from '../src/voz.js';
import { CLIENTES, DEUDAS, FIJOS } from '../src/seed.js';

const datos = {
  deudas: DEUDAS.map((d, i) => ({ ...d, id: 100 + i, activa: true })),
  fijos: FIJOS.map((f, i) => ({ ...f, id: 200 + i, activo: true })),
  clientes: [...CLIENTES, { nombre: 'Lezama', grupo: 'alejandro' }].map((c, i) => ({ ...c, id: 300 + i, activo: true })),
};
const nombre = (lista, id) => lista.find((x) => x.id === id)?.nombre;
const HOY = '2026-10-28';
const v = (frase) => interpretar(frase, datos, HOY).valores;

test('números dichos con palabras', () => {
  assert.equal(numerosEnCifras(normalizar('mil quinientos')).trim(), '1500');
  assert.equal(numerosEnCifras(normalizar('cuatrocientos ochenta y cinco pesos')).trim(), '485');
  assert.equal(numerosEnCifras(normalizar('583 con 17')).trim(), '583.17');
  assert.equal(numerosEnCifras(normalizar('gastos medicamentos mamá 854 50')).trim(), 'gastos medicamentos mama 854.50');
  assert.equal(numerosEnCifras(normalizar('1383 80')).trim(), '1383.80');
  assert.equal(numerosEnCifras(normalizar('$1,265.50')).trim(), '1265.50');
  assert.equal(numerosEnCifras(normalizar('un café de cincuenta')).trim(), 'un cafe de 50');
});

test('gasto con categoría y tarjeta', () => {
  const r = v('Gasté 485 de comida con la NU');
  assert.equal(r.tipo, 'gasto');
  assert.equal(r.monto, 485);
  assert.equal(r.categoria, 'Comida');
  assert.equal(nombre(datos.deudas, r.deudaId), 'TDC NU');
});

test('gasto en efectivo sin tarjeta, con fecha de ayer', () => {
  const r = v('ayer pagué la cena 395 pesos');
  assert.equal(r.tipo, 'gasto');
  assert.equal(r.categoria, 'Comida');
  assert.equal(r.deudaId, undefined);
  assert.equal(r.fecha, '2026-10-27');
});

test('pago fijo reconocido por su nombre', () => {
  const r = v('le di dos mil a Nina');
  assert.equal(nombre(datos.fijos, r.fijoId), 'Semana Nina');
  assert.equal(r.monto, 2000);
  assert.equal(nombre(datos.fijos, v('pagué la luz 3600').fijoId), 'Luz');
  assert.equal(nombre(datos.fijos, v('cargué gasolina 500').fijoId), 'Gasolina');
});

test('pago a tarjeta o préstamo', () => {
  let r = v('Pagué 1265 a la NU');
  assert.equal(r.tipo, 'pago_deuda');
  assert.equal(nombre(datos.deudas, r.deudaId), 'TDC NU');
  r = v('abono de 2067 a Klar');
  assert.equal(nombre(datos.deudas, r.deudaId), 'TDC KLAR');
  r = v('pagué el préstamo de Klar 1590.09');
  assert.equal(nombre(datos.deudas, r.deudaId), 'Préstamo Klar');
  assert.equal(r.monto, 1590.09);
  r = v('pagué 2003 a BBVA oro');
  assert.equal(nombre(datos.deudas, r.deudaId), 'TDC BBVA ORO');
  r = v('pago a mercado libre 1555.39');
  assert.equal(nombre(datos.deudas, r.deudaId), 'Mercado Libre');
});

test('ingresos de clientes', () => {
  let r = v('Me pagó Lugosa 583 con 17');
  assert.equal(r.tipo, 'ingreso');
  assert.equal(nombre(datos.clientes, r.clienteId), 'Lugosa');
  assert.equal(r.monto, 583.17);
  r = v('me depositaron de Vista Hermosa 3500 el 15');
  assert.equal(nombre(datos.clientes, r.clienteId), 'Vista Hermosa Trading & Consulting');
  assert.equal(r.fecha, '2026-10-15');
  r = v('cobré a Kimberly seiscientos');
  assert.equal(nombre(datos.clientes, r.clienteId), 'Kimberly Porter Villalobos');
  assert.equal(r.monto, 600);
});

test('si falta el monto lo avisa', () => {
  assert.deepEqual(interpretar('gasté en el super', datos, HOY).faltan, ['monto']);
});
