// Cálculos puros (sin base de datos): fechas, pagos fijos, deudas y clientes.
// Las fechas se manejan como texto 'AAAA-MM-DD' en hora local.

export const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const pad = (n) => String(n).padStart(2, '0');

export function aTexto(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function aFecha(s) {
  const [a, m, d] = s.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function hoy() {
  return aTexto(new Date());
}

export function sumarDias(s, n) {
  const d = aFecha(s);
  d.setDate(d.getDate() + n);
  return aTexto(d);
}

export function diasEntre(desde, hasta) {
  return Math.round((aFecha(hasta) - aFecha(desde)) / 86400000);
}

export function diasDelMes(anio, mes) {
  return new Date(anio, mes + 1, 0).getDate();
}

// Fecha con el día pedido, recortado al último día del mes (31 → 30 en noviembre).
export function fechaDelMes(anio, mes, dia) {
  return aTexto(new Date(anio, mes, Math.min(dia, diasDelMes(anio, mes))));
}

// Periodo mensual: { anio, mes (0-11) } → primer y último día.
export function rangoMes({ anio, mes }) {
  return { desde: fechaDelMes(anio, mes, 1), hasta: fechaDelMes(anio, mes, 31) };
}

export function mesDe(s) {
  const d = aFecha(s);
  return { anio: d.getFullYear(), mes: d.getMonth() };
}

export function moverMes({ anio, mes }, n) {
  const d = new Date(anio, mes + n, 1);
  return { anio: d.getFullYear(), mes: d.getMonth() };
}

export function nombreMes({ anio, mes }) {
  return `${MESES[mes]} ${anio}`;
}

export function enRango(fecha, desde, hasta) {
  return fecha >= desde && fecha <= hasta;
}

const dinero = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
export function pesos(n) {
  return dinero.format(Math.round((n || 0) * 100) / 100);
}

export function redondear(n) {
  return Math.round(n * 100) / 100;
}

export function fechaCorta(s) {
  const d = aFecha(s);
  return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`;
}

// ---------- Pagos fijos ----------
// frecuencia: semanal (dia = 0-6, día de la semana), quincenal (dia y dia+15),
// mensual (dia del mes), bimestral (dia del mes, en meses alternos desde mesInicio 0-11),
// unico (fecha).

export function ocurrenciasFijo(fijo, desde, hasta) {
  const fechas = [];
  if (fijo.frecuencia === 'unico') {
    if (fijo.fecha && enRango(fijo.fecha, desde, hasta)) fechas.push(fijo.fecha);
    return fechas;
  }
  if (fijo.frecuencia === 'semanal') {
    let f = desde;
    const dif = (Number(fijo.dia) - aFecha(f).getDay() + 7) % 7;
    f = sumarDias(f, dif);
    while (f <= hasta) {
      fechas.push(f);
      f = sumarDias(f, 7);
    }
    return fechas;
  }
  let { anio, mes } = mesDe(desde);
  const fin = mesDe(hasta);
  while (anio < fin.anio || (anio === fin.anio && mes <= fin.mes)) {
    const dia = Number(fijo.dia) || 1;
    const candidatas = [];
    if (fijo.frecuencia === 'mensual') candidatas.push(fechaDelMes(anio, mes, dia));
    if (fijo.frecuencia === 'quincenal') {
      candidatas.push(fechaDelMes(anio, mes, dia));
      candidatas.push(fechaDelMes(anio, mes, dia + 15));
    }
    if (fijo.frecuencia === 'bimestral') {
      const inicio = Number(fijo.mesInicio) || 0;
      if ((((mes - inicio) % 2) + 2) % 2 === 0) candidatas.push(fechaDelMes(anio, mes, dia));
    }
    for (const c of candidatas) if (enRango(c, desde, hasta) && !fechas.includes(c)) fechas.push(c);
    ({ anio, mes } = moverMes({ anio, mes }, 1));
  }
  return fechas.sort();
}

// Estado de un pago fijo en un periodo. Los pagos parciales se acumulan:
// la ocurrencia i queda cubierta cuando lo pagado alcanza monto × (i + 1).
export function estadoFijo(fijo, movimientos, desde, hasta) {
  const fechas = ocurrenciasFijo(fijo, desde, hasta);
  const programado = redondear(fijo.monto * fechas.length);
  const pagado = redondear(
    movimientos
      .filter((m) => m.fijoId === fijo.id && enRango(m.fecha, desde, hasta))
      .reduce((s, m) => s + m.monto, 0),
  );
  const ocurrencias = fechas.map((fecha, i) => {
    const cubierto = Math.max(0, Math.min(fijo.monto, pagado - fijo.monto * i));
    return { fecha, cubierto: redondear(cubierto), falta: redondear(fijo.monto - cubierto) };
  });
  return { fechas, programado, pagado, restante: redondear(Math.max(0, programado - pagado)), ocurrencias };
}

// ---------- Deudas (tarjetas y préstamos) ----------
// frecuencia: mensual (diaPago), quincenal (diaPago y diaPago+15), unico (fechaPago), sin fecha.

export function fechasPagoDeuda(deuda, desde, hasta) {
  if (deuda.frecuencia === 'unico') return deuda.fechaPago && enRango(deuda.fechaPago, desde, hasta) ? [deuda.fechaPago] : [];
  if (!deuda.diaPago) return [];
  return ocurrenciasFijo({ frecuencia: deuda.frecuencia, dia: deuda.diaPago }, desde, hasta);
}

export function saldoDeuda(deuda, movimientos) {
  let saldo = deuda.saldoInicial || 0;
  for (const m of movimientos) {
    if (m.deudaId !== deuda.id || m.fecha < deuda.fechaSaldo) continue;
    if (m.tipo === 'gasto') saldo += m.monto;
    if (m.tipo === 'pago_deuda') saldo -= m.monto;
  }
  return redondear(saldo);
}

// Próximo pago, cuánto se ha pagado en el ciclo (desde el vencimiento anterior)
// y el nivel: ok (cubrió el pago sin intereses), parcial (cubrió el mínimo), pendiente o vencido.
export function estadoDeuda(deuda, movimientos, fechaHoy) {
  const saldo = saldoDeuda(deuda, movimientos);
  const anteriores = fechasPagoDeuda(deuda, sumarDias(fechaHoy, -62), sumarDias(fechaHoy, -1));
  const siguientes = fechasPagoDeuda(deuda, fechaHoy, sumarDias(fechaHoy, 62));
  const anterior = anteriores[anteriores.length - 1] || null;
  const proxima = siguientes[0] || null;
  const inicioCiclo = anterior ? sumarDias(anterior, 1) : deuda.fechaSaldo;
  const pagos = movimientos.filter((m) => m.deudaId === deuda.id && m.tipo === 'pago_deuda');
  const pagadoCiclo = redondear(pagos.filter((m) => m.fecha >= inicioCiclo && m.fecha <= fechaHoy).reduce((s, m) => s + m.monto, 0));
  const objetivo = Math.min(deuda.pagoSinIntereses || 0, Math.max(saldo, 0)) || 0;
  const minimo = Math.min(deuda.minimo || 0, objetivo) || 0;
  const restante = redondear(Math.max(0, objetivo - pagadoCiclo));

  // Vencido: el vencimiento anterior fue hace 10 días o menos, después de empezar a usar la app,
  // y lo pagado alrededor de esa fecha no alcanzó el mínimo.
  let vencido = false;
  if (anterior && anterior >= deuda.fechaSaldo && diasEntre(anterior, fechaHoy) <= 10 && minimo > 0) {
    const pagadoAlrededor = pagos
      .filter((m) => m.fecha >= sumarDias(anterior, -25) && m.fecha <= fechaHoy)
      .reduce((s, m) => s + m.monto, 0);
    vencido = pagadoAlrededor < minimo;
  }

  let nivel = 'pendiente';
  if (saldo <= 0) nivel = 'liquidada';
  else if (vencido) nivel = 'vencido';
  else if (objetivo === 0 || pagadoCiclo >= objetivo) nivel = 'ok';
  else if (minimo > 0 && pagadoCiclo >= minimo) nivel = 'parcial';
  const diasParaPago = proxima ? diasEntre(fechaHoy, proxima) : null;
  const corte = deuda.tipo === 'tarjeta' && proxima ? fechaCorte(proxima, deuda.diaCorte) : null;
  return { saldo, proxima, anterior, corte, diasParaPago, pagadoCiclo, objetivo, minimo, restante, nivel };
}

// Si la tarjeta trae su día de corte (diaCorte), el corte es el último día con ese número antes del pago.
// Si no, Alejandro toma como fecha de corte una semana antes de la fecha de pago.
export const DIAS_CORTE_ANTES_DE_PAGO = 7;
export function fechaCorte(fechaPago, diaCorte) {
  if (!diaCorte) return sumarDias(fechaPago, -DIAS_CORTE_ANTES_DE_PAGO);
  let { anio, mes } = mesDe(fechaPago);
  let corte = fechaDelMes(anio, mes, diaCorte);
  if (corte >= fechaPago) {
    ({ anio, mes } = moverMes({ anio, mes }, -1));
    corte = fechaDelMes(anio, mes, diaCorte);
  }
  return corte;
}

// ---------- Clientes ----------
// Lo cobrado de más queda como anticipo, no como "por recibir" negativo.
export function estadoCliente(cliente, movimientos, desde, hasta) {
  const recibido = redondear(
    movimientos
      .filter((m) => m.tipo === 'ingreso' && m.clienteId === cliente.id && enRango(m.fecha, desde, hasta))
      .reduce((s, m) => s + m.monto, 0),
  );
  const esperado = cliente.esperado || 0;
  return {
    esperado,
    recibido,
    porRecibir: redondear(Math.max(0, esperado - recibido)),
    anticipo: esperado > 0 ? redondear(Math.max(0, recibido - esperado)) : 0,
  };
}

// ---------- Resumen del mes ----------
export function resumenMes(movimientos, desde, hasta) {
  const delMes = movimientos.filter((m) => enRango(m.fecha, desde, hasta));
  const suma = (tipo) => redondear(delMes.filter((m) => m.tipo === tipo).reduce((s, m) => s + m.monto, 0));
  const ingresos = suma('ingreso');
  const gastos = suma('gasto');
  const pagosDeuda = suma('pago_deuda');
  return { ingresos, gastos, pagosDeuda, balance: redondear(ingresos - gastos - pagosDeuda) };
}

// Avisos de los próximos `dias` días (y vencidos): deudas y pagos fijos sin cubrir.
export function proximosPagos({ deudas, fijos, movimientos }, fechaHoy, dias = 7) {
  const hasta = sumarDias(fechaHoy, dias);
  const avisos = [];
  for (const d of deudas) {
    if (!d.activa) continue;
    const e = estadoDeuda(d, movimientos, fechaHoy);
    if (e.corte && e.corte >= fechaHoy && e.corte <= hasta && e.saldo > 0) {
      avisos.push({ tipo: 'corte', id: d.id, nombre: d.nombre, fecha: e.corte });
    }
    if (e.nivel === 'vencido') {
      avisos.push({ tipo: 'deuda', id: d.id, nombre: d.nombre, fecha: e.anterior, monto: Math.max(e.restante, e.minimo), vencido: true });
    } else if (e.proxima && e.proxima <= hasta && e.restante > 0) {
      avisos.push({ tipo: 'deuda', id: d.id, nombre: d.nombre, fecha: e.proxima, monto: e.restante, minimo: e.minimo });
    }
  }
  for (const f of fijos) {
    if (!f.activo) continue;
    const { desde: inicioMes } = rangoMes(mesDe(fechaHoy));
    const { hasta: finMesSig } = rangoMes(mesDe(hasta));
    // Se calcula por mes para que los pagos parciales del mes cuenten.
    let mes = mesDe(inicioMes);
    while (rangoMes(mes).desde <= finMesSig) {
      const r = rangoMes(mes);
      for (const o of estadoFijo(f, movimientos, r.desde, r.hasta).ocurrencias) {
        if (o.falta > 0 && o.fecha <= hasta && o.fecha >= sumarDias(fechaHoy, -7)) {
          avisos.push({ tipo: 'fijo', id: f.id, nombre: f.nombre, fecha: o.fecha, monto: o.falta, vencido: o.fecha < fechaHoy });
        }
      }
      mes = moverMes(mes, 1);
    }
  }
  return avisos.sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
}
