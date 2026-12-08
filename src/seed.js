// Datos iniciales tomados del esquema de Alejandro al 28 de octubre de 2026.
// Los saldos de las deudas son la columna RESTA (ya descontados los pagos de octubre).
// Lo pagado y cobrado en octubre se importa con fecha 2026-10-01 para que el mes cuadre con el Excel.

export const FECHA_SALDOS = '2026-10-28';
export const FECHA_IMPORTADO = '2026-10-01';
export const NOTA_IMPORTADO = 'Esquema de octubre (28 oct)';
// Versiones anteriores del esquema de octubre; al actualizar, sus movimientos importados se reemplazan.
export const NOTAS_ANTERIORES = ['Importado del Excel de octubre'];

// frecuencia: semanal (dia 0-6, 5 = viernes), quincenal, mensual, bimestral, unico
export const FIJOS = [
  { nombre: 'Semana Nina', monto: 2000, categoria: 'Personas', frecuencia: 'semanal', dia: 5, pagadoOct: 6000 },
  { nombre: 'Semana Xavi', monto: 1800, categoria: 'Personas', frecuencia: 'semanal', dia: 5, pagadoOct: 5400 },
  { nombre: 'Medicamentos y citas médicas', monto: 4500, categoria: 'Salud', frecuencia: 'mensual', dia: 1, pagadoOct: 2500 },
  { nombre: 'Teléfono celular', monto: 897.1, categoria: 'Hogar y servicios', frecuencia: 'mensual', dia: 1, pagadoOct: 897.1 },
  { nombre: 'Luz', monto: 3600, categoria: 'Hogar y servicios', frecuencia: 'mensual', dia: 1, pagadoOct: 0 },
  { nombre: 'Agua', monto: 590, categoria: 'Hogar y servicios', frecuencia: 'mensual', dia: 1, pagadoOct: 0 },
  { nombre: 'Internet', monto: 1450, categoria: 'Hogar y servicios', frecuencia: 'mensual', dia: 1, pagadoOct: 1450 },
  { nombre: 'Gasolina', monto: 4000, categoria: 'Transporte', frecuencia: 'mensual', dia: 1, pagadoOct: 3000 },
  { nombre: 'Gas', monto: 1200, categoria: 'Hogar y servicios', frecuencia: 'mensual', dia: 1, pagadoOct: 1200 },
  { nombre: 'Contalink', monto: 500, categoria: 'Trabajo y suscripciones', frecuencia: 'mensual', dia: 1, pagadoOct: 500 },
  { nombre: 'Claude', monto: 350, categoria: 'Trabajo y suscripciones', frecuencia: 'mensual', dia: 1, pagadoOct: 350 },
  { nombre: 'Rodolfo', monto: 1500, categoria: 'Personas', frecuencia: 'mensual', dia: 1, pagadoOct: 1500 },
];

// tipo: tarjeta | prestamo; frecuencia: mensual (diaPago), quincenal (diaPago y +15), unico, o sin fecha
// pagadoOct: columna IMPORTE PAGADO del esquema del 28 de octubre.
export const DEUDAS = [
  { nombre: 'TDC NU', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 28, saldoInicial: 3902.81, minimo: 765, pagoSinIntereses: 3259.18, pagadoOct: 1000 },
  { nombre: 'TDC PLATA', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 7, saldoInicial: 5422.96, minimo: 1000, pagoSinIntereses: 5422.96 },
  { nombre: 'TDC KLAR', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 4, saldoInicial: 3392.24, minimo: 700, pagoSinIntereses: 4392.24, pagadoOct: 1000 },
  { nombre: 'TDC KONFIO', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 3, saldoInicial: 0, minimo: 0, pagoSinIntereses: 0 },
  { nombre: 'TDC INVEX', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 25, saldoInicial: 6314.31, minimo: 644.24, pagoSinIntereses: 6788.2, pagadoOct: 644.24 },
  { nombre: 'TDC BRADESCAR', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 13, saldoInicial: 4007.88, minimo: 490, pagoSinIntereses: 4557.88, pagadoOct: 550 },
  { nombre: 'TDC BBVA ORO', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 26, saldoInicial: 41846.17, minimo: 3003.11, pagoSinIntereses: 11660.02, pagadoOct: 1000 },
  { nombre: 'TDC BBVA AZUL', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 12, saldoInicial: 13065.66, minimo: 998.21, pagoSinIntereses: 13065.66 },
  { nombre: 'Préstamo BBVA personal', tipo: 'prestamo', frecuencia: 'quincenal', diaPago: 15, saldoInicial: 30409.39, minimo: 1800, pagoSinIntereses: 1800, pagadoOct: 1800 },
  // Stori: liquidada el 27 de octubre; su siguiente fecha de pago es el 18 de noviembre.
  { nombre: 'TDC STORI', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 18, saldoInicial: 0, minimo: 0, pagoSinIntereses: 0, pagoLiquidacion: { fecha: '2026-10-27', monto: 577.89 } },
  { nombre: 'TDC DIDI', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 19, saldoInicial: 4021.69, minimo: 500, pagoSinIntereses: 4521.69, pagadoOct: 500 },
  { nombre: 'Préstamo DiDi', tipo: 'prestamo', frecuencia: 'mensual', diaPago: 30, saldoInicial: 5560.71, minimo: 812.54, pagoSinIntereses: 812.54, pagadoOct: 815 },
  { nombre: 'Préstamo Creditea', tipo: 'prestamo', frecuencia: 'quincenal', diaPago: 15, saldoInicial: 6523.28, minimo: 980, pagoSinIntereses: 980, pagadoOct: 1888 },
  { nombre: 'Mercado Libre', tipo: 'tarjeta', frecuencia: 'mensual', diaPago: 11, saldoInicial: 1555.39, minimo: 996.16, pagoSinIntereses: 1137.24 },
  { nombre: 'Préstamo Klar', tipo: 'prestamo', frecuencia: 'mensual', diaPago: 28, saldoInicial: 17151.04, minimo: 1590.09, pagoSinIntereses: 1590.09, pagadoOct: 1930 },
  { nombre: 'Préstamo BUAP', tipo: 'prestamo', frecuencia: 'unico', saldoInicial: 10320, minimo: 10320, pagoSinIntereses: 10320 },
  { nombre: 'TDC Banco Azteca', tipo: 'tarjeta', frecuencia: 'sin_fecha', saldoInicial: 30000, minimo: 0, pagoSinIntereses: 30000 },
];

// grupo: sueldo | alejandro | tio | otro; esperado = lo que debería pagar cada mes
export const CLIENTES = [
  { nombre: 'Sueldos y salarios', grupo: 'sueldo', esperado: 16000, recibidoOct: 12000 },
  { nombre: 'Martina Abraham', grupo: 'alejandro', esperado: 1500 },
  { nombre: 'Refaccionaria Diesel Moreno', grupo: 'alejandro', esperado: 1750, recibidoOct: 1750 },
  { nombre: 'Gaia Alternativa Solar', grupo: 'alejandro', esperado: 4000 },
  { nombre: 'Alba Moreno Mejía', grupo: 'alejandro', esperado: 250, recibidoOct: 250 },
  { nombre: 'María Esther Mejía Valdivia', grupo: 'alejandro', esperado: 250, recibidoOct: 250 },
  { nombre: 'Marina González Ramírez', grupo: 'alejandro', esperado: 800, recibidoOct: 800 },
  { nombre: 'David Olea Suárez', grupo: 'alejandro', esperado: 500 },
  { nombre: 'Jesús González Cano', grupo: 'alejandro', esperado: 1000, recibidoOct: 1000 },
  { nombre: 'Valentín Jasso Hernández', grupo: 'alejandro', esperado: 250, recibidoOct: 250 },
  { nombre: 'Vista Hermosa Trading & Consulting', grupo: 'alejandro', esperado: 3500 },
  { nombre: 'José Luis Hernández Mora', grupo: 'alejandro', esperado: 1500 },
  { nombre: 'Arturo Zurita', grupo: 'alejandro', esperado: 750 },
  { nombre: 'Vidal Betsabé Renteral López', grupo: 'alejandro', esperado: 800, recibidoOct: 800 },
  { nombre: 'Bernabé Estévez Panamá', grupo: 'alejandro', esperado: 500 },
  { nombre: 'María Guadalupe Hernández Lara', grupo: 'alejandro', esperado: 500 },
  { nombre: 'Aranely Sulamita Rodríguez López', grupo: 'alejandro', esperado: 800, recibidoOct: 800 },
  { nombre: 'Kimberly Porter Villalobos', grupo: 'alejandro', esperado: 600, recibidoOct: 600 },
  { nombre: 'Francisco Javier Menocal Arce', grupo: 'alejandro', esperado: 6000, recibidoOct: 6000 },
  { nombre: 'Mefiboset Rodríguez López', grupo: 'alejandro', esperado: 800, recibidoOct: 800 },
  { nombre: 'Integramentes', grupo: 'alejandro', esperado: 1750, recibidoOct: 1750 },
  { nombre: 'Argenis Alan Mora Ramírez', grupo: 'alejandro', esperado: 800 },
  { nombre: 'José Antonio Lezama Paseiro', grupo: 'alejandro', esperado: 400, recibidoOct: 400 },
  { nombre: 'CEDA', grupo: 'alejandro', esperado: 1500, recibidoOct: 1500 },
  { nombre: 'Jorge', grupo: 'alejandro', esperado: 1000, recibidoOct: 1000 },
  { nombre: 'Cigala', grupo: 'alejandro', esperado: 3500, recibidoOct: 3500 },
  // Comisiones variables (sin monto esperado fijo), del Excel de septiembre
  { nombre: 'Lascania', grupo: 'tio', esperado: 0 },
  { nombre: 'Lugosa', grupo: 'tio', esperado: 0 },
  { nombre: 'Hugo Lagunes', grupo: 'tio', esperado: 0 },
  { nombre: 'Pinta Service', grupo: 'tio', esperado: 0 },
  { nombre: 'Argeniz', grupo: 'alejandro', esperado: 0 },
  { nombre: 'Max Torres', grupo: 'alejandro', esperado: 0 },
  { nombre: 'Grupsa', grupo: 'alejandro', esperado: 0 },
];

export const CATEGORIAS_GASTO = [
  'Hogar y servicios',
  'Personas',
  'Salud',
  'Transporte',
  'Trabajo y suscripciones',
  'Comida',
  'Personal',
  'Varios',
  'Ahorro',
];

export const GRUPOS_CLIENTE = {
  sueldo: 'Sueldo',
  alejandro: 'Clientes Alejandro',
  tio: 'Clientes del tío',
  otro: 'Otros ingresos',
};
