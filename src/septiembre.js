// Cobros y pagos reales de septiembre 2026, de la pestaña "sep" del Excel (periodo 1 sep – 2 oct).
// Las comisiones y gastos varios traen su fecha; lo que en el Excel no tiene fecha se registra el 1 de septiembre,
// y los pagos a tarjetas en su fecha de vencimiento. Lo del 1 y 2 de octubre se deja el 30 de septiembre
// para que no se mezcle con el esquema de octubre.

export const NOTA_SEPTIEMBRE = 'Importado del Excel de septiembre';
const SIN_FECHA = '2026-09-01';

// Clientes de comisión que no venían en el esquema de octubre.
export const CLIENTES_NUEVOS = [
  { nombre: 'Lezama', grupo: 'alejandro', esperado: 0 },
  { nombre: 'Dispensadores', grupo: 'alejandro', esperado: 0 },
  { nombre: 'Papá Córdoba', grupo: 'alejandro', esperado: 0 },
  { nombre: 'Comisión Alf Sr. Pedro', grupo: 'alejandro', esperado: 0 },
  { nombre: 'Manejo de carga', grupo: 'alejandro', esperado: 0 },
];

// Préstamo que se terminó de pagar en septiembre.
export const DEUDAS_LIQUIDADAS = [
  { nombre: 'Préstamo Carlos', tipo: 'prestamo', frecuencia: 'quincenal', diaPago: 15, saldoInicial: 0, minimo: 0, pagoSinIntereses: 0 },
];

const ingreso = (cliente, monto, fecha = SIN_FECHA, nota) => ({ tipo: 'ingreso', cliente, monto, fecha, nota });
const fijo = (nombre, monto, fecha = SIN_FECHA, nota) => ({ tipo: 'gasto', fijo: nombre, monto, fecha, nota });
const gasto = (nota, categoria, monto, fecha, extra) => ({ tipo: 'gasto', categoria, monto, fecha, nota: extra ? `${nota}, ${extra}` : nota });
const pago = (deuda, monto, fecha = SIN_FECHA) => ({ tipo: 'pago_deuda', deuda, monto, fecha });

export const MOVIMIENTOS_SEPTIEMBRE = [
  // Ingresos por cliente (columna RECIBIDO)
  ingreso('Sueldos y salarios', 20000),
  ingreso('Refaccionaria Diesel Moreno', 1750),
  ingreso('Gaia Alternativa Solar', 3000),
  ingreso('Alba Moreno Mejía', 250),
  ingreso('María Esther Mejía Valdivia', 250),
  ingreso('Marina González Ramírez', 800),
  ingreso('David Olea Suárez', 1500),
  ingreso('Jesús González Cano', 1000),
  ingreso('Valentín Jasso Hernández', 250),
  ingreso('Vista Hermosa Trading & Consulting', 7000),
  ingreso('José Luis Hernández Mora', 3000),
  ingreso('Arturo Zurita', 1500),
  ingreso('Vidal Betsabé Renteral López', 800),
  ingreso('Bernabé Estévez Panamá', 1000),
  ingreso('María Guadalupe Hernández Lara', 1000),
  ingreso('Kimberly Porter Villalobos', 800),
  ingreso('Francisco Javier Menocal Arce', 6000),
  ingreso('Mefiboset Rodríguez López', 700),
  ingreso('Integramentes', 2250),
  ingreso('Argenis Alan Mora Ramírez', 800),
  ingreso('José Antonio Lezama Paseiro', 400),
  ingreso('CEDA', 3500),
  ingreso('Jorge', 1500),
  ingreso('Cigala', 3500),

  // Comisiones clientes del tío
  ingreso('Lascania', 862.06, '2026-09-01'),
  ingreso('Lugosa', 617.56, '2026-09-03'),
  ingreso('Lugosa', 388.32, '2026-09-10'),
  ingreso('Lugosa', 583.17, '2026-09-17'),
  ingreso('Hugo Lagunes', 15.62, '2026-09-18'),
  ingreso('Hugo Lagunes', 150, '2026-09-18'),
  ingreso('Lugosa', 436.32, '2026-09-24'),
  ingreso('Pinta Service', 1590, '2026-09-30'),

  // Comisiones clientes de Alejandro
  ingreso('Argeniz', 420, '2026-09-01'),
  ingreso('Lezama', 2160, '2026-09-03'),
  ingreso('Dispensadores', 930.05, '2026-09-08'),
  ingreso('Papá Córdoba', 72.5, '2026-09-10'),
  ingreso('Comisión Alf Sr. Pedro', 1000, '2026-09-10'),
  ingreso('Max Torres', 1897.74, '2026-09-17'),
  ingreso('Manejo de carga', 1280.64, '2026-09-22'),
  ingreso('Argeniz', 840, '2026-09-23'),
  ingreso('Max Torres', 1255.92, '2026-09-24', 'Max Torres (Abraham)'),
  ingreso('Max Torres', 1054.86, '2026-09-25', 'Max Torres (Abraham)'),
  ingreso('Papá Córdoba', 199.5, '2026-09-25'),
  ingreso('Argeniz', 420, '2026-09-30'),
  ingreso('Grupsa', 1500, '2026-09-30', 'cobrado el 1 oct'),

  // Pagos fijos (columna IMPORTE PAGADO)
  fijo('Semana Nina', 11500),
  fijo('Semana Xavi', 9000),
  fijo('Medicamentos y citas médicas', 3100),
  fijo('Teléfono celular', 897.1),
  fijo('Luz', 7104),
  fijo('Agua', 590),
  fijo('Internet', 1450),
  fijo('Gasolina', 3990.85),
  fijo('Contalink', 500),
  fijo('Claude', 350),
  fijo('Rodolfo', 1500, '2026-09-09'),
  fijo('Rodolfo', 2000, '2026-09-09'),
  fijo('Rodolfo', 1500, '2026-09-30', 'pagado el 2 oct'),

  // Gastos varios con fecha
  gasto('Cena', 'Comida', 590, '2026-09-08'),
  gasto('Desayuno', 'Comida', 237, '2026-09-09'),
  gasto('Reparto mesa', 'Varios', 400, '2026-09-09'),
  gasto('Comida', 'Comida', 485, '2026-09-10'),
  gasto('Actas', 'Varios', 100, '2026-09-10'),
  gasto('Perfumes', 'Personal', 500, '2026-09-11'),
  gasto('Desayuno', 'Comida', 120, '2026-09-11'),
  gasto('Cursos', 'Trabajo y suscripciones', 1000, '2026-09-15'),
  gasto('Carro', 'Transporte', 11200, '2026-09-24'),
  gasto('SAT', 'Trabajo y suscripciones', 1110, '2026-09-24'),
  gasto('Curso Cursiv', 'Trabajo y suscripciones', 1506.5, '2026-09-24'),
  gasto('Comida', 'Comida', 178, '2026-09-24'),
  gasto('Cena', 'Comida', 395, '2026-09-25'),
  gasto('Chedraui', 'Comida', 157.04, '2026-09-28'),
  gasto('Ida a Córdoba', 'Transporte', 941.5, '2026-09-28'),
  gasto('Renta Gulag', 'Varios', 2200, '2026-09-28'),
  gasto('Cena', 'Comida', 451, '2026-09-30', 'pagado el 1 oct'),
  gasto('Cursos', 'Trabajo y suscripciones', 197.34, '2026-09-30', 'pagado el 1 oct'),
  gasto('Pitbul', 'Varios', 1500, '2026-09-30', '2do pago, pagado el 2 oct'),

  // Pagos a tarjetas y préstamos (en su fecha de vencimiento)
  pago('TDC NU', 1265, '2026-09-18'),
  pago('TDC KLAR', 700, '2026-09-25'),
  pago('TDC INVEX', 1000, '2026-09-25'),
  pago('TDC BRADESCAR', 1107, '2026-09-14'),
  pago('TDC BBVA ORO', 2774.83, '2026-09-26'),
  pago('TDC BBVA AZUL', 1338.57, '2026-09-12'),
  pago('Préstamo BBVA personal', 3200),
  pago('TDC STORI', 2000, '2026-09-27'),
  pago('TDC DIDI', 500, '2026-09-18'),
  pago('Préstamo Creditea', 1900),
  pago('Préstamo Carlos', 2600),
];
