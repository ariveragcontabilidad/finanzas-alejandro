// Entiende frases dichas o escritas ("gasté 485 de comida con la NU", "me pagó Lugosa 583.17")
// y las convierte en un movimiento para confirmar. Funciona sin internet y sin claves.
import { fechaDelMes, sumarDias } from './calc.js';

export function normalizar(s) {
  return ` ${s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[¿?¡!;:"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
}

// ---------- Números dichos con palabras ----------
const UNIDADES = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29 };
const DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
const CENTENAS = { cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900 };
const PALABRA_NUMERO = new Set([...Object.keys(UNIDADES), ...Object.keys(DECENAS), ...Object.keys(CENTENAS), 'mil', 'y']);

function palabrasANumero(palabras) {
  let total = 0;
  let actual = 0;
  for (const p of palabras) {
    if (p === 'y') continue;
    if (p === 'mil') {
      total += (actual || 1) * 1000;
      actual = 0;
    } else actual += UNIDADES[p] ?? DECENAS[p] ?? CENTENAS[p] ?? 0;
  }
  return total + actual;
}

// Cambia "mil quinientos" por "1500" y "583 con 17" por "583.17".
export function numerosEnCifras(texto) {
  const palabras = texto.trim().split(' ');
  const esNumero = (p) => PALABRA_NUMERO.has(p) && p !== 'y';
  const salida = [];
  for (let i = 0; i < palabras.length; ) {
    // "un"/"una" solo cuentan como número si les sigue otro ("un mil"); "un café" no es 1.
    const empieza = esNumero(palabras[i]) && !(['un', 'una'].includes(palabras[i]) && !esNumero(palabras[i + 1] || ''));
    if (!empieza) {
      salida.push(palabras[i++]);
      continue;
    }
    let j = i;
    while (j < palabras.length && (esNumero(palabras[j]) || (palabras[j] === 'y' && esNumero(palabras[j + 1] || '')))) j++;
    salida.push(String(palabrasANumero(palabras.slice(i, j))));
    i = j;
  }
  return ` ${salida.join(' ')} `
    .replace(/(\d)[,\s](\d{3})(?!\d)/g, '$1$2') // 1,265 o 1 265 → 1265
    .replace(/(\d+) (?:pesos )?con (\d{1,2}) (?:centavos )?/g, '$1.$2 ')
    .replace(/ (\d{3,}) (\d{2}) /g, ' $1.$2 ') // "854 50" (dictado de pesos y centavos) → 854.50
    .replace(/\$\s?/g, ' ')
    .replace(/ pesos /g, ' ');
}

// ---------- Fecha ----------
function extraerFecha(texto, fechaHoy) {
  if (/ (antier|anteayer|antes de ayer) /.test(texto)) return { fecha: sumarDias(fechaHoy, -2), texto: texto.replace(/ (antier|anteayer|antes de ayer) /, ' ') };
  if (/ ayer /.test(texto)) return { fecha: sumarDias(fechaHoy, -1), texto: texto.replace(/ ayer /, ' ') };
  const m = texto.match(/ el (?:dia )?(\d{1,2})(?: de este mes)? /);
  if (m) {
    const dia = Number(m[1]);
    const [a, mes, d] = fechaHoy.split('-').map(Number);
    let fecha = fechaDelMes(a, mes - 1, dia);
    if (dia > d) fecha = fechaDelMes(a, mes - 2, dia); // un día que aún no llega es del mes pasado
    return { fecha, texto: texto.replace(m[0], ' ') };
  }
  return { fecha: fechaHoy, texto };
}

// ---------- Nombres ----------
const RELLENO = new Set(['tdc', 'prestamo', 'tarjeta', 'de', 'del', 'la', 'el', 'y', '&', 'trading', 'consulting', 'services', 'sr.', 'sr']);

function palabrasClave(nombre) {
  return normalizar(nombre).trim().split(' ').filter((p) => p.length > 1 && !RELLENO.has(p));
}

const contiene = (texto, frase) => texto.includes(` ${frase} `);

// Deuda mencionada: todas sus palabras clave (sin "TDC" ni "Préstamo") deben aparecer.
// Si dice "préstamo" o "crédito" se prefiere el préstamo; si no, la tarjeta.
function buscarDeuda(texto, deudas, soloTarjetas = false) {
  const prestamo = / (prestamo|credito) /.test(texto);
  const candidatas = deudas
    .filter((d) => d.activa !== false || soloTarjetas === false)
    .filter((d) => !soloTarjetas || d.tipo === 'tarjeta')
    .map((d) => ({ d, claves: palabrasClave(d.nombre) }))
    .filter(({ claves }) => claves.length && claves.every((c) => contiene(texto, c)))
    .sort((a, b) => b.claves.length - a.claves.length || (prestamo ? (a.d.tipo === 'prestamo' ? -1 : 1) : a.d.tipo === 'tarjeta' ? -1 : 1));
  // "BBVA" solo: si hay varias, se prefiere la que dijo con más palabras; sin más datos no se adivina.
  if (candidatas.length > 1 && candidatas[0].claves.length === candidatas[1].claves.length && candidatas[0].d.tipo === candidatas[1].d.tipo) return null;
  return candidatas[0]?.d || null;
}

// Cliente: su nombre completo, sus dos primeras palabras o la primera si es poco común (4+ letras).
function buscarCliente(texto, clientes) {
  let mejor = null;
  let puntos = 0;
  for (const c of clientes) {
    const claves = palabrasClave(c.nombre);
    let p = 0;
    if (claves.every((k) => contiene(texto, k))) p = 10 + claves.length;
    else if (claves.length >= 2 && contiene(texto, `${claves[0]} ${claves[1]}`)) p = 5;
    else if (claves[0]?.length >= 4 && contiene(texto, claves[0])) p = 2;
    if (p > puntos || (p === puntos && p > 0 && c.activo && !mejor?.activo)) {
      mejor = c;
      puntos = p;
    }
  }
  return mejor;
}

const SINONIMOS_FIJO = {
  'semana nina': ['nina'],
  'semana xavi': ['xavi', 'javi'],
  'medicamentos y citas medicas': ['medicamento', 'medicamentos', 'medicina', 'medicinas', 'cita medica', 'doctor', 'consulta'],
  'telefono celular': ['celular', 'telefono', 'recarga'],
  luz: ['luz', 'cfe'],
  agua: ['agua'],
  internet: ['internet'],
  gasolina: ['gasolina'],
  gas: ['gas'],
  contalink: ['contalink'],
  claude: ['claude'],
  rodolfo: ['rodolfo'],
};

function buscarFijo(texto, fijos) {
  for (const f of fijos) {
    const clave = normalizar(f.nombre).trim();
    const sinonimos = SINONIMOS_FIJO[clave] || [clave];
    if (sinonimos.some((s) => contiene(texto, s))) return f;
  }
  return null;
}

const CATEGORIAS = [
  ['Comida', ['comida', 'cena', 'desayuno', 'almuerzo', 'comi', 'cene', 'desayune', 'tacos', 'super', 'supermercado', 'chedraui', 'walmart', 'soriana', 'oxxo', 'despensa', 'mandado', 'cafe', 'restaurante']],
  ['Transporte', ['uber', 'taxi', 'camion', 'pasaje', 'estacionamiento', 'caseta', 'casetas', 'carro', 'coche', 'taller', 'llanta', 'mecanico', 'viaje']],
  ['Salud', ['farmacia', 'doctor', 'medicina', 'dentista', 'analisis', 'hospital']],
  ['Personal', ['ropa', 'zapatos', 'perfume', 'perfumes', 'regalo', 'corte de pelo', 'peluqueria']],
  ['Trabajo y suscripciones', ['curso', 'cursos', 'sat', 'impuesto', 'impuestos', 'software', 'suscripcion', 'papeleria']],
  ['Hogar y servicios', ['renta', 'luz', 'agua', 'gas', 'internet', 'limpieza', 'reparacion']],
];

function buscarCategoria(texto) {
  for (const [categoria, palabras] of CATEGORIAS) if (palabras.some((p) => contiene(texto, p))) return categoria;
  return null;
}

const VERBOS_INGRESO = / (me pago|me pagaron|me deposito|me depositaron|me transfirio|me transfirieron|cobre|recibi|ingreso|deposito de|pago de cliente|comision de) /;
const VERBOS_PAGO = / (pague|abone|abono|liquide|pago a|pago de|pago la|pago el) /;

// Resultado: valores para el formulario de Registrar, más lo que se entendió y lo que falta.
export function interpretar(dicho, { deudas, fijos, clientes }, fechaHoy) {
  let texto = numerosEnCifras(normalizar(dicho));
  const f = extraerFecha(texto, fechaHoy);
  texto = f.texto;
  const montos = [...texto.matchAll(/ (\d+(?:\.\d{1,2})?) /g)].map((m) => Number(m[1])).filter((n) => n > 0);
  const monto = montos.length ? Math.max(...montos) : undefined;

  const r = { fecha: f.fecha, monto, nota: dicho.trim() };
  const faltan = [];

  if (VERBOS_INGRESO.test(texto)) {
    r.tipo = 'ingreso';
    const c = buscarCliente(texto, clientes);
    if (c) r.clienteId = c.id;
    else faltan.push('cliente');
  } else {
    const deudaPagada = VERBOS_PAGO.test(texto) ? buscarDeuda(texto, deudas.filter((d) => d.activa)) : null;
    if (deudaPagada && !/ con (la |el |mi )?(tarjeta |tdc )?/.test(texto.split(' ' + palabrasClave(deudaPagada.nombre)[0] + ' ')[0])) {
      r.tipo = 'pago_deuda';
      r.deudaId = deudaPagada.id;
    } else {
      r.tipo = 'gasto';
      const fijo = buscarFijo(texto, fijos.filter((x) => x.activo));
      if (fijo) {
        r.fijoId = fijo.id;
        r.categoria = fijo.categoria;
      } else {
        r.categoria = buscarCategoria(texto) || 'Varios';
      }
      // "con la NU", "con mi tarjeta BBVA Oro": compra con tarjeta de crédito.
      const conTarjeta = texto.match(/ con (?:la |el |mi )?(?:tarjeta |tdc )?(.+)$/);
      if (conTarjeta) {
        const tarjeta = buscarDeuda(` ${conTarjeta[1]} `, deudas.filter((d) => d.activa), true);
        if (tarjeta) r.deudaId = tarjeta.id;
      }
    }
  }
  if (!monto) faltan.push('monto');
  return { valores: r, faltan };
}

// Descripción corta de lo entendido, para mostrarla antes de guardar.
export function resumenEntendido({ valores }, { deudas, fijos, clientes }) {
  const nombre = (lista, id) => lista.find((x) => x.id === id)?.nombre;
  const partes = [];
  if (valores.tipo === 'ingreso') partes.push(`Ingreso de ${nombre(clientes, valores.clienteId) || 'cliente sin identificar'}`);
  if (valores.tipo === 'pago_deuda') partes.push(`Pago a ${nombre(deudas, valores.deudaId)}`);
  if (valores.tipo === 'gasto') {
    partes.push(`Gasto: ${nombre(fijos, valores.fijoId) || valores.categoria}`);
    if (valores.deudaId) partes.push(`con ${nombre(deudas, valores.deudaId)}`);
  }
  return partes.join(' ');
}
