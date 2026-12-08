// Saldos al inicio de diciembre 2026, de la hoja que Alejandro mandó el 8 de diciembre.
// Reemplazan los saldos de octubre: cada deuda arranca de nuevo con este saldo el 8 de diciembre (en la hoja
// todavía no hay pagos a deudas en diciembre, y los pagos del 2, 4 y 6 de diciembre ya quedaron atrás).
// diaCorte y diaPago salen de las columnas FECHA DE CORTE y PAGO VENCE de la hoja.

export const FECHA_SALDOS_DIC = '2026-12-08';
export const NOTA_DICIEMBRE = 'Saldos de diciembre (hoja del 8 dic)';

// pagoSinIntereses: en tarjetas, lo que dice la hoja (el saldo completo); en préstamos, la cuota.
export const DEUDAS_DIC = [
  { nombre: 'TDC NU', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 28, diaCorte: 18, saldoInicial: 4943.46, minimo: 765, pagoSinIntereses: 4943.46 },
  { nombre: 'TDC PLATA', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 6, diaCorte: 7, saldoInicial: 7649.25, minimo: 400, pagoSinIntereses: 7649.25 },
  // Alejandro confirmó el 8 dic: vence el 4 de enero.
  { nombre: 'TDC KLAR', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 4, diaCorte: 25, saldoInicial: 4631.77, minimo: 700, pagoSinIntereses: 4631.77 },
  { nombre: 'TDC KONFIO', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 28, diaCorte: 18, saldoInicial: 0, minimo: 0, pagoSinIntereses: 0 },
  { nombre: 'TDC INVEX', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 28, diaCorte: 5, saldoInicial: 6813.22, minimo: 495, pagoSinIntereses: 6813.22 },
  { nombre: 'TDC BRADESCAR', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 14, diaCorte: 20, saldoInicial: 3972.62, minimo: 700, pagoSinIntereses: 3972.62 },
  // BBVA Oro corta el 26 y se paga 15 días después (Alejandro, 8 dic): el día 11.
  { nombre: 'TDC BBVA ORO', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 11, diaCorte: 26, saldoInicial: 41296.7, minimo: 2849.04, pagoSinIntereses: 41296.7 },
  { nombre: 'TDC BBVA AZUL', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 2, diaCorte: 12, saldoInicial: 11848.85, minimo: 998.21, pagoSinIntereses: 11848.85 },
  { nombre: 'Préstamo BBVA personal', tipo: 'prestamo', frecuencia: 'quincenal', diaPago: 15, saldoInicial: 26585.58, minimo: 1800, pagoSinIntereses: 1800 },
  // Stori se paga con los $2,000 semanales que también cubren la semana de Nina (Alejandro, 8 dic).
  { nombre: 'TDC STORI', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 2, diaCorte: 27, saldoInicial: 1925.66, minimo: 0, pagoSinIntereses: 1925.66 },
  { nombre: 'TDC DIDI', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 18, diaCorte: 3, saldoInicial: 3451.66, minimo: 500, pagoSinIntereses: 3451.66 },
  { nombre: 'Préstamo DiDi', tipo: 'prestamo', frecuencia: 'mensual', diaPago: 15, saldoInicial: 4414.09, minimo: 548.82, pagoSinIntereses: 548.82 },
  { nombre: 'Préstamo Creditea', tipo: 'prestamo', frecuencia: 'quincenal', diaPago: 15, saldoInicial: 3689.42, minimo: 980, pagoSinIntereses: 980 },
  { nombre: 'Mercado Libre', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 11, saldoInicial: 1261.84, minimo: 1261.84, pagoSinIntereses: 1261.84 },
  { nombre: 'Préstamo Klar', tipo: 'prestamo', frecuencia: 'mensual', diaPago: 26, saldoInicial: 15377.58, minimo: 1590.09, pagoSinIntereses: 1590.09 },
  { nombre: 'Préstamo BUAP', tipo: 'prestamo', frecuencia: 'unico', saldoInicial: 10320, minimo: 10320, pagoSinIntereses: 10320 },
  { nombre: 'TDC Banco Azteca', tipo: 'tarjeta', frecuencia: 'sin_fecha', saldoInicial: 30000, minimo: 0, pagoSinIntereses: 30000 },
];

// Lo ya pagado y cobrado en diciembre según la hoja (columnas IMPORTE PAGADO y RECIBIDO).
export const PAGADO_DIC = [
  { fijo: 'Semana Nina', monto: 2000 },
  { fijo: 'Semana Xavi', monto: 1800 },
  { fijo: 'Medicamentos y citas médicas', monto: 1500 },
  { fijo: 'Internet', monto: 1450 },
  { fijo: 'Gasolina', monto: 1000 },
];
export const RECIBIDO_DIC = [{ cliente: 'Sueldos y salarios', monto: 4000 }];

// Correcciones del 8 de diciembre para quien ya abrió la app con la hoja: solo estos campos.
export const AJUSTE_DIC = {
  clave: 'ajuste-dic-2026-12-08',
  deudas: {
    'TDC BRADESCAR': { minimo: 700 },
    'TDC BBVA ORO': { diaPago: 11, diaCorte: 26 },
    'TDC KONFIO': { activa: false },
  },
};
