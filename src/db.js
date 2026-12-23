import Dexie from 'dexie';
import { CLIENTES, DEUDAS, FECHA_IMPORTADO, FECHA_SALDOS, FIJOS, NOTA_IMPORTADO, NOTAS_ANTERIORES } from './seed.js';
import { FONDO } from './plan.js';
import { AJUSTE_DIC, DEUDAS_DIC, FECHA_SALDOS_DIC, NOTA_DICIEMBRE, PAGADO_DIC, RECIBIDO_DIC } from './diciembre.js';
import { CLIENTES_NUEVOS, DEUDAS_LIQUIDADAS, MOVIMIENTOS_SEPTIEMBRE, NOTA_SEPTIEMBRE } from './septiembre.js';

// Los datos viven en el celular (IndexedDB). En una etapa siguiente se sincronizan con Supabase.
export const db = new Dexie('finanzas-alejandro');

db.version(1).stores({
  movimientos: '++id, fecha, tipo, categoria, deudaId, fijoId, clienteId',
  deudas: '++id, nombre, activa',
  fijos: '++id, nombre, activo',
  clientes: '++id, nombre, grupo, activo',
});

const TABLAS = ['movimientos', 'deudas', 'fijos', 'clientes'];

// Aplica el esquema de octubre (al 28 oct): crea o actualiza tarjetas, préstamos, fijos y clientes por nombre,
// y reemplaza los movimientos importados de octubre. Lo que registraste tú en la app no se toca.
export async function aplicarEsquemaOctubre() {
  await db.transaction('rw', db.movimientos, db.deudas, db.fijos, db.clientes, async () => {
    if ((await db.movimientos.filter((m) => m.origen === NOTA_IMPORTADO).count()) > 0) return;
    await db.movimientos.filter((m) => NOTAS_ANTERIORES.includes(m.origen) || NOTAS_ANTERIORES.includes(m.nota)).delete();
    const importado = { fecha: FECHA_IMPORTADO, nota: '', origen: NOTA_IMPORTADO };
    const upsert = async (tabla, nombre, valores) => {
      const actual = await db.table(tabla).where('nombre').equals(nombre).first();
      if (actual) {
        await db.table(tabla).update(actual.id, valores);
        return actual.id;
      }
      return db.table(tabla).add({ nombre, ...valores });
    };

    for (const { nombre, pagadoOct, ...f } of FIJOS) {
      const existe = await db.fijos.where('nombre').equals(nombre).first();
      const id = existe ? existe.id : await db.fijos.add({ nombre, ...f, activo: true });
      const categoria = existe ? existe.categoria : f.categoria;
      if (pagadoOct) await db.movimientos.add({ ...importado, tipo: 'gasto', monto: pagadoOct, categoria, fijoId: id });
    }
    for (const { nombre, pagadoOct, pagoLiquidacion, ...d } of DEUDAS) {
      const id = await upsert('deudas', nombre, { ...d, fechaSaldo: FECHA_SALDOS, activa: true });
      if (pagadoOct) await db.movimientos.add({ ...importado, tipo: 'pago_deuda', monto: pagadoOct, categoria: 'Deudas', deudaId: id });
      if (pagoLiquidacion) {
        await db.movimientos.add({ ...importado, ...pagoLiquidacion, tipo: 'pago_deuda', categoria: 'Deudas', deudaId: id, nota: 'Liquidada' });
      }
    }
    for (const { nombre, recibidoOct, ...c } of CLIENTES) {
      const existe = await db.clientes.where('nombre').equals(nombre).first();
      const id = existe ? (await db.clientes.update(existe.id, { esperado: c.esperado }), existe.id) : await db.clientes.add({ nombre, ...c, activo: true });
      if (recibidoOct) await db.movimientos.add({ ...importado, tipo: 'ingreso', monto: recibidoOct, categoria: 'Ingresos', clienteId: id });
    }
  });
}

// Agrega los cobros y pagos reales de septiembre una sola vez (también a quien ya usaba la app).
export async function cargarSeptiembre() {
  await db.transaction('rw', db.movimientos, db.deudas, db.fijos, db.clientes, async () => {
    if ((await db.movimientos.filter((m) => m.origen === NOTA_SEPTIEMBRE).count()) > 0) return;
    const porNombre = async (tabla) => new Map((await db.table(tabla).toArray()).map((x) => [x.nombre, x.id]));
    for (const c of CLIENTES_NUEVOS) if (!(await db.clientes.where('nombre').equals(c.nombre).count())) await db.clientes.add({ ...c, activo: true });
    for (const d of DEUDAS_LIQUIDADAS) {
      if (!(await db.deudas.where('nombre').equals(d.nombre).count())) await db.deudas.add({ ...d, fechaSaldo: FECHA_SALDOS, activa: false });
    }
    const [clientes, fijos, deudas] = [await porNombre('clientes'), await porNombre('fijos'), await porNombre('deudas')];
    const categoriaFijo = new Map((await db.fijos.toArray()).map((f) => [f.nombre, f.categoria]));
    for (const m of MOVIMIENTOS_SEPTIEMBRE) {
      const registro = { fecha: m.fecha, tipo: m.tipo, monto: m.monto, nota: m.nota || '', origen: NOTA_SEPTIEMBRE };
      if (m.tipo === 'ingreso') Object.assign(registro, { categoria: 'Ingresos', clienteId: clientes.get(m.cliente) });
      if (m.tipo === 'pago_deuda') Object.assign(registro, { categoria: 'Deudas', deudaId: deudas.get(m.deuda) });
      if (m.tipo === 'gasto' && m.fijo) Object.assign(registro, { categoria: categoriaFijo.get(m.fijo), fijoId: fijos.get(m.fijo) });
      if (m.tipo === 'gasto' && !m.fijo) registro.categoria = m.categoria;
      await db.movimientos.add(registro);
    }
  });
}

// Saldos al inicio de diciembre: actualiza cada deuda (saldo, corte, pago, mínimo) y agrega lo ya pagado y cobrado
// en diciembre según la hoja, descontando lo que ya hayas registrado tú en la app ese mes. Corre una sola vez.
export async function aplicarDiciembre() {
  await db.transaction('rw', db.movimientos, db.deudas, db.fijos, db.clientes, async () => {
    if ((await db.movimientos.filter((m) => m.origen === NOTA_DICIEMBRE).count()) > 0) return;
    if (await db.deudas.filter((d) => d.fechaSaldo === FECHA_SALDOS_DIC).count()) return;
    for (const d of DEUDAS_DIC) {
      const valores = { ...d, fechaSaldo: FECHA_SALDOS_DIC, activa: d.saldoInicial > 0 };
      if (d.frecuencia !== 'unico') valores.fechaPago = undefined;
      const actual = await db.deudas.where('nombre').equals(d.nombre).first();
      if (actual) await db.deudas.update(actual.id, valores);
      else await db.deudas.add(valores);
    }
    const base = { fecha: '2026-12-01', nota: '', origen: NOTA_DICIEMBRE };
    const enDiciembre = (m) => m.fecha >= '2026-12-01' && m.fecha <= '2026-12-31';
    for (const { fijo, monto } of PAGADO_DIC) {
      const f = await db.fijos.where('nombre').equals(fijo).first();
      if (!f) continue;
      const ya = (await db.movimientos.filter((m) => m.fijoId === f.id && enDiciembre(m)).toArray()).reduce((s, m) => s + m.monto, 0);
      if (monto - ya > 0) await db.movimientos.add({ ...base, tipo: 'gasto', monto: monto - ya, categoria: f.categoria, fijoId: f.id });
    }
    for (const { cliente, monto } of RECIBIDO_DIC) {
      const c = await db.clientes.where('nombre').equals(cliente).first();
      if (!c) continue;
      const ya = (await db.movimientos.filter((m) => m.tipo === 'ingreso' && m.clienteId === c.id && enDiciembre(m)).toArray()).reduce((s, m) => s + m.monto, 0);
      if (monto - ya > 0) await db.movimientos.add({ ...base, tipo: 'ingreso', monto: monto - ya, categoria: 'Ingresos', clienteId: c.id });
    }
  });
}

// Fondo de emergencia: $500 cada quincena (15 y 30) como pago fijo, para que tenga aviso y se vea lo juntado.
export async function crearFondo() {
  if (await db.fijos.where('nombre').equals(FONDO).count()) return;
  await db.fijos.add({ nombre: FONDO, monto: 500, categoria: 'Ahorro', frecuencia: 'quincenal', dia: 15, activo: true });
}

// Aplica una sola vez las correcciones que Alejandro confirmó después de cargar la hoja.
export async function aplicarAjusteDiciembre() {
  if (typeof localStorage !== 'undefined' && localStorage.getItem(AJUSTE_DIC.clave)) return;
  for (const [nombre, valores] of Object.entries(AJUSTE_DIC.deudas)) {
    const d = await db.deudas.where('nombre').equals(nombre).first();
    if (d) await db.deudas.update(d.id, valores);
  }
  if (typeof localStorage !== 'undefined') localStorage.setItem(AJUSTE_DIC.clave, '1');
}

// Correcciones del 22 de diciembre que pidió Alejandro, aplicadas una sola vez en su celular:
// la liquidación de Creditea registrada como gasto pasa a pago de deuda, los $2,000 extra a Nina dejan de contar
// como su semana, y Stori vuelve a tener saldo ($1,925.66 al 22 dic) porque volvió a usar la tarjeta.
export async function aplicarAjuste22Dic() {
  const clave = 'ajuste-2026-12-22';
  if (typeof localStorage !== 'undefined' && localStorage.getItem(clave)) return;
  await db.transaction('rw', db.movimientos, db.deudas, async () => {
    const creditea = await db.deudas.where('nombre').equals('Préstamo Creditea').first();
    const nota = (m) => (m.nota || '').toLowerCase();
    const liquidacion = await db.movimientos.filter((m) => m.tipo === 'gasto' && m.fecha === '2026-12-22' && m.monto === 749 && nota(m).includes('creditea')).first();
    if (liquidacion && creditea) {
      await db.movimientos.update(liquidacion.id, { tipo: 'pago_deuda', categoria: 'Deudas', deudaId: creditea.id, fijoId: undefined, nota: 'Liquidación Creditea' });
      await db.deudas.update(creditea.id, { activa: false });
    }
    const extraNina = await db.movimientos.filter((m) => m.tipo === 'gasto' && m.fecha === '2026-12-22' && m.monto === 2000 && nota(m).includes('extra')).first();
    if (extraNina) await db.movimientos.update(extraNina.id, { fijoId: undefined, categoria: 'Personas' });
    const stori = await db.deudas.where('nombre').equals('TDC STORI').first();
    if (stori) await db.deudas.update(stori.id, { saldoInicial: 1925.66, fechaSaldo: '2026-12-22', pagoSinIntereses: 1925.66, activa: true });
  });
  if (typeof localStorage !== 'undefined') localStorage.setItem(clave, '1');
}

export async function iniciar() {
  await aplicarEsquemaOctubre();
  await cargarSeptiembre();
  await aplicarDiciembre();
  await aplicarAjusteDiciembre();
  await aplicarAjuste22Dic();
  await crearFondo();
}

export async function exportar() {
  const datos = { app: 'finanzas-alejandro', version: 1, exportado: new Date().toISOString() };
  for (const t of TABLAS) datos[t] = await db.table(t).toArray();
  return datos;
}

export async function importar(datos) {
  if (datos?.app !== 'finanzas-alejandro') throw new Error('El archivo no es un respaldo de esta app.');
  await db.transaction('rw', TABLAS, async () => {
    for (const t of TABLAS) {
      await db.table(t).clear();
      await db.table(t).bulkAdd(datos[t] || []);
    }
  });
}

export async function reiniciar() {
  await db.transaction('rw', TABLAS, async () => {
    for (const t of TABLAS) await db.table(t).clear();
  });
  await iniciar();
}
