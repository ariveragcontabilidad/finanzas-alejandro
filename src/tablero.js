// Tablero: de dónde viene y a dónde se va el dinero, y consejos del día calculados con tus datos.
// Funciones puras (sin base de datos), para poder probarlas.
import { diasEntre, enRango, estadoCliente, fechaCorta, mesDe, moverMes, nombreMes, pesos, proximosPagos, rangoMes, redondear, resumenMes } from './calc.js';
import { estadoPlan, fondoAhorro, gastosVariosQuincena } from './plan.js';

const suma = (lista) => redondear(lista.reduce((s, m) => s + m.monto, 0));

// A dónde se fue el dinero del periodo: categorías de gasto más "Tarjetas y préstamos", de mayor a menor.
export function salidasPorCategoria(movimientos, desde, hasta) {
  const mapa = new Map();
  for (const m of movimientos) {
    if (!enRango(m.fecha, desde, hasta)) continue;
    // Una compra con tarjeta no sale de tu bolsa hoy: se paga después como pago de deuda.
    if (m.tipo === 'gasto' && m.deudaId) continue;
    const clave = m.tipo === 'pago_deuda' ? 'Tarjetas y préstamos' : m.tipo === 'gasto' ? m.categoria || 'Varios' : null;
    if (clave) mapa.set(clave, (mapa.get(clave) || 0) + m.monto);
  }
  const total = redondear([...mapa.values()].reduce((s, v) => s + v, 0));
  return {
    total,
    filas: [...mapa.entries()]
      .map(([nombre, monto]) => ({ nombre, monto: redondear(monto), pct: total ? monto / total : 0 }))
      .sort((a, b) => b.monto - a.monto),
  };
}

// De dónde vino: sueldo, clientes fijos, comisiones variables (clientes sin monto esperado) y clientes del tío.
export function entradasPorOrigen(movimientos, clientes, desde, hasta) {
  const porId = new Map(clientes.map((c) => [c.id, c]));
  const origen = (c) => {
    if (!c) return 'Otros ingresos';
    if (c.grupo === 'sueldo') return 'Sueldo';
    if (c.grupo === 'tio') return 'Clientes del tío';
    if (c.grupo === 'alejandro') return c.esperado > 0 ? 'Clientes (iguala mensual)' : 'Comisiones variables';
    return 'Otros ingresos';
  };
  const mapa = new Map();
  for (const m of movimientos) {
    if (m.tipo !== 'ingreso' || !enRango(m.fecha, desde, hasta)) continue;
    const k = origen(porId.get(m.clienteId));
    mapa.set(k, (mapa.get(k) || 0) + m.monto);
  }
  const total = redondear([...mapa.values()].reduce((s, v) => s + v, 0));
  return {
    total,
    filas: [...mapa.entries()]
      .map(([nombre, monto]) => ({ nombre, monto: redondear(monto), pct: total ? monto / total : 0 }))
      .sort((a, b) => b.monto - a.monto),
  };
}

// Entró, salió y diferencia de los últimos n meses (el más reciente al final).
export function ultimosMeses(movimientos, mes, n = 6) {
  const filas = [];
  for (let i = n - 1; i >= 0; i--) {
    const m = moverMes(mes, -i);
    const { desde, hasta } = rangoMes(m);
    const r = resumenMes(movimientos.filter((x) => !(x.tipo === 'gasto' && x.deudaId)), desde, hasta);
    const salio = redondear(r.gastos + r.pagosDeuda);
    filas.push({ mes: m, nombre: nombreMes(m), entro: r.ingresos, salio, diferencia: redondear(r.ingresos - salio) });
  }
  return filas.filter((f, i) => f.entro || f.salio || i === filas.length - 1);
}

// Gastos que parecen repetidos: mismo monto y categoría, sin ser pago fijo, con 7 días o menos de diferencia.
export function posiblesDuplicados(movimientos, desde, hasta) {
  const gastos = movimientos.filter((m) => m.tipo === 'gasto' && !m.fijoId && enRango(m.fecha, desde, hasta)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const pares = [];
  for (let i = 0; i < gastos.length; i++) {
    for (let j = i + 1; j < gastos.length; j++) {
      const a = gastos[i];
      const b = gastos[j];
      if (diasEntre(a.fecha, b.fecha) > 7) break;
      if (a.monto === b.monto && a.categoria === b.categoria && a.monto >= 100) pares.push([a, b]);
    }
  }
  return pares;
}

// Consejos generales: uno distinto cada día.
export const CONSEJOS_DEL_DIA = [
  'Antes de comprar algo que no estaba en tu plan, espera 24 horas. La mayoría de las ganas se pasan.',
  'Registra cada gasto el mismo día, aunque sea de $20. Lo que no se anota es lo que se escapa.',
  'Paga primero, gasta después: el día que cobras, aparta los pagos del plan antes de cualquier otra cosa.',
  'Lleva comida preparada al trabajo dos días a la semana: son unos $1,000 al mes menos en comidas fuera.',
  'Las tarjetas se quedan en casa. Sal solo con el efectivo o el débito del gasto del día.',
  'Cobra el día 1 a tus clientes de iguala. Un recordatorio amable a tiempo vale más que tres atrasados.',
  'Cada tarjeta que liquidas libera su mínimo: ese dinero va completo a la siguiente deuda, no al gasto.',
  'Revisa una vez a la semana tus estados de cuenta: un cargo que no reconoces se reclama mejor rápido.',
  'Un pago mínimo de BBVA Oro es casi todo interés. Cada peso extra que le pongas sí baja la deuda.',
  'Si te ofrecen un préstamo nuevo para pagar los otros, no lo aceptes sin revisar la tasa: casi siempre sale más caro.',
  'El fondo de emergencia no es para pagar tarjetas ni para antojos: es para que no vuelvas a usar una tarjeta cuando algo pase.',
  'Pide a tus clientes que te paguen por transferencia: es más fácil registrarlo y no se mezcla con el efectivo del día.',
];

// Consejos de hoy, del más urgente al más general. nivel: urgente | alerta | bien | idea
export function consejosDeHoy(datos, fechaHoy) {
  const { movimientos, deudas, clientes } = datos;
  const lista = [];
  const mes = mesDe(fechaHoy);
  const { desde, hasta } = rangoMes(mes);
  const diaMes = Number(fechaHoy.slice(8));

  // 1. Pagos que vencen pronto.
  const pagos = proximosPagos(datos, fechaHoy, 3).filter((a) => a.tipo === 'deuda' || a.tipo === 'fijo');
  const vencidos = pagos.filter((a) => a.vencido && a.tipo === 'deuda');
  if (vencidos.length) {
    lista.push({ nivel: 'urgente', titulo: `Tienes ${vencidos.length === 1 ? 'un pago vencido' : `${vencidos.length} pagos vencidos`}`, texto: `${vencidos.map((a) => `${a.nombre} ${pesos(a.monto)}`).join(', ')}. Págalo hoy: cada día de atraso suma intereses moratorios y afecta tu buró.` });
  }
  const proximos = pagos.filter((a) => !a.vencido && a.tipo === 'deuda');
  if (proximos.length) {
    const total = redondear(proximos.reduce((s, a) => s + a.monto, 0));
    lista.push({ nivel: 'alerta', titulo: `En 3 días vencen ${pesos(total)}`, texto: `${proximos.map((a) => `${a.nombre} el ${fechaCorta(a.fecha)}`).join(', ')}. Aparta ese dinero hoy para que no se te vaya en otra cosa.` });
  }

  // 2. Compras con tarjeta este mes.
  const conTarjeta = movimientos.filter((m) => m.tipo === 'gasto' && m.deudaId && enRango(m.fecha, desde, hasta));
  if (conTarjeta.length) {
    const nombres = [...new Set(conTarjeta.map((m) => deudas.find((d) => d.id === m.deudaId)?.nombre).filter(Boolean))];
    lista.push({ nivel: 'alerta', titulo: `Este mes compraste ${pesos(suma(conTarjeta))} con tarjeta`, texto: `Con ${nombres.join(', ')}. Es deuda nueva que borra lo que ya pagaste. Si no hay efectivo para algo, ese algo espera.` });
  }

  // 3. Gastos varios de la quincena contra el tope, y al ritmo de los días.
  const v = gastosVariosQuincena(movimientos, fechaHoy);
  const diasQ = diasEntre(v.desde, v.hasta) + 1;
  const transcurridos = diasEntre(v.desde, fechaHoy) + 1;
  if (v.queda < 0) {
    lista.push({ nivel: 'alerta', titulo: `Te pasaste ${pesos(-v.queda)} en gastos varios`, texto: `Llevas ${pesos(v.gastado)} de ${pesos(v.tope)} en esta quincena. Hasta el ${fechaCorta(v.hasta)}, solo lo indispensable: lo que sobra se descuenta de un pago del plan.` });
  } else if (v.gastado > (v.tope * transcurridos) / diasQ + 200) {
    lista.push({ nivel: 'alerta', titulo: 'Vas rápido en gastos varios', texto: `Llevas ${pesos(v.gastado)} y apenas va el día ${transcurridos} de ${diasQ}. Te quedan ${pesos(v.queda)}: unos ${pesos(v.queda / Math.max(1, diasQ - transcurridos + 1))} por día.` });
  } else {
    lista.push({ nivel: 'bien', titulo: 'Vas bien en gastos varios', texto: `Te quedan ${pesos(v.queda)} hasta el ${fechaCorta(v.hasta)}, unos ${pesos(v.queda / Math.max(1, diasQ - transcurridos + 1))} por día.` });
  }

  // 4. Gastos que parecen repetidos.
  const dup = posiblesDuplicados(movimientos, desde, hasta);
  if (dup.length) {
    const [a, b] = dup[0];
    lista.push({ nivel: 'alerta', titulo: '¿Registraste un gasto dos veces?', texto: `${pesos(a.monto)} de ${a.categoria} el ${fechaCorta(a.fecha)} y otra vez el ${fechaCorta(b.fecha)}. Si es el mismo, bórralo en Movimientos.` });
  }

  // 5. Cobros pendientes (después del día 5).
  if (diaMes >= 5) {
    const pend = clientes
      .filter((c) => c.activo && c.esperado > 0)
      .map((c) => ({ c, e: estadoCliente(c, movimientos, desde, hasta) }))
      .filter(({ e }) => e.porRecibir > 0)
      .sort((x, y) => y.e.porRecibir - x.e.porRecibir);
    if (pend.length) {
      const total = redondear(pend.reduce((s, p) => s + p.e.porRecibir, 0));
      lista.push({ nivel: diaMes >= 15 ? 'alerta' : 'idea', titulo: `Te faltan ${pesos(total)} por cobrar`, texto: `Empieza por ${pend.slice(0, 3).map(({ c, e }) => `${c.nombre} (${pesos(e.porRecibir)})`).join(', ')}. Tu plan depende de esos cobros.` });
    }
  }

  // 6. Comisiones extra del mes: a dónde mandarlas.
  const extra = suma(movimientos.filter((m) => m.tipo === 'ingreso' && enRango(m.fecha, desde, hasta) && clientes.find((c) => c.id === m.clienteId && !(c.esperado > 0) && c.grupo !== 'sueldo')));
  if (extra > 0) {
    lista.push({ nivel: 'bien', titulo: `Llevas ${pesos(extra)} de comisiones extra este mes`, texto: 'No están en tu presupuesto: úsalas para cubrir el faltante del plan y lo que sobre, a la tarjeta más chica que tengas.' });
  }

  // 7. Plan: faltante de la siguiente quincena.
  const q = estadoPlan(datos).find((x) => !x.completa && x.hasta >= fechaHoy);
  if (q?.faltante > 0) {
    lista.push({ nivel: 'idea', titulo: `Para el ${fechaCorta(q.fecha)} faltan ${pesos(q.faltante)}`, texto: 'Junta ese dinero con comisiones extra o recortando gastos varios desde hoy, no al final.' });
  }

  // 8. Fondo de emergencia.
  const fondo = fondoAhorro(datos);
  if (fondo.falta > 0) {
    lista.push({ nivel: fondo.juntado > 0 ? 'bien' : 'idea', titulo: `Fondo de emergencia: ${pesos(fondo.juntado)} de ${pesos(fondo.meta)}`, texto: fondo.juntado > 0 ? `Vas en ${Math.round((fondo.juntado / fondo.meta) * 100)}%. Sigue con $500 cada quincena.` : 'Empieza con $500 esta quincena, aunque sea poco.' });
  }

  // 9. Sin registrar en días.
  const ultimo = movimientos.filter((m) => m.fecha <= fechaHoy && !m.origen).map((m) => m.fecha).sort().pop();
  if (ultimo && diasEntre(ultimo, fechaHoy) >= 3) {
    lista.push({ nivel: 'idea', titulo: `Llevas ${diasEntre(ultimo, fechaHoy)} días sin registrar nada`, texto: 'Anota lo de estos días con el micrófono: "gasté 200 de comida ayer".' });
  }

  // 10. Consejo general del día.
  const n = diasEntre('2026-01-01', fechaHoy);
  lista.push({ nivel: 'idea', titulo: 'Consejo del día', texto: CONSEJOS_DEL_DIA[((n % CONSEJOS_DEL_DIA.length) + CONSEJOS_DEL_DIA.length) % CONSEJOS_DEL_DIA.length] });

  return lista;
}
