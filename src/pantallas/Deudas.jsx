import { useState } from 'react';
import { db } from '../db.js';
import { estadoDeuda, fechaCorta, hoy, pesos, redondear } from '../calc.js';
import { Avance, ETIQUETA_NIVEL } from '../comunes.jsx';

const FRECUENCIAS = { mensual: 'Mensual', quincenal: 'Quincenal', unico: 'Pago único', sin_fecha: 'Sin fecha' };

export default function Deudas({ datos, registrar, fechaHoy }) {
  const [editar, setEditar] = useState(null);
  const [verLiquidadas, setVerLiquidadas] = useState(false);
  const filas = datos.deudas
    .map((d) => ({ d, e: estadoDeuda(d, datos.movimientos, fechaHoy) }))
    .filter(({ d }) => d.activa || verLiquidadas)
    // Liquidadas al final; las demás por fecha de pago más cercana.
    .sort((a, b) => (a.e.nivel === 'liquidada') - (b.e.nivel === 'liquidada') || (a.e.proxima || '9999').localeCompare(b.e.proxima || '9999'));
  const total = redondear(filas.filter(({ d }) => d.activa).reduce((s, { e }) => s + Math.max(0, e.saldo), 0));
  const porPagar = redondear(filas.filter(({ d }) => d.activa).reduce((s, { e }) => s + e.restante, 0));

  return (
    <>
      <section className="tarjeta resumen">
        <div className="fila"><span>Deuda total</span><strong>{pesos(total)}</strong></div>
        <div className="fila"><span>Por pagar este ciclo (sin intereses)</span><strong>{pesos(porPagar)}</strong></div>
      </section>

      <ul className="lista tarjetas">
        {filas.map(({ d, e }) => (
          <li key={d.id} className={`deuda ${e.nivel}`}>
            <div className="fila">
              <strong>{d.nombre}</strong>
              <span className={`etiqueta ${e.nivel}`}>{ETIQUETA_NIVEL[e.nivel]}</span>
            </div>
            <div className="fila grande">
              <span>Saldo</span>
              <strong>{pesos(e.saldo)}</strong>
            </div>
            <dl className="detalles">
              <div><dt>Pago</dt><dd>{e.proxima ? `${fechaCorta(e.proxima)} (${e.diasParaPago === 0 ? 'hoy' : `en ${e.diasParaPago} d`})` : FRECUENCIAS[d.frecuencia]}</dd></div>
              {e.corte && <div><dt>Corte</dt><dd>{fechaCorta(e.corte)}</dd></div>}
              <div><dt>Mínimo</dt><dd>{pesos(e.minimo)}</dd></div>
              <div><dt>{d.tipo === 'tarjeta' ? 'Sin intereses' : 'Cuota'}</dt><dd>{pesos(e.objetivo)}</dd></div>
              <div><dt>Pagado</dt><dd>{pesos(e.pagadoCiclo)}</dd></div>
              <div><dt>Falta</dt><dd><strong>{pesos(e.restante)}</strong></dd></div>
            </dl>
            <Avance valor={e.pagadoCiclo} total={e.objetivo} nivel={e.nivel} />
            <div className="acciones">
              <button className="chico secundario" onClick={() => setEditar(d)}>Editar</button>
              {d.tipo === 'tarjeta' && (
                <button className="chico secundario" onClick={() => registrar({ tipo: 'gasto', deudaId: d.id })}>Compra</button>
              )}
              <button className="chico" onClick={() => registrar({ tipo: 'pago_deuda', deudaId: d.id, monto: e.restante || undefined })}>Pagar</button>
            </div>
          </li>
        ))}
      </ul>

      <div className="acciones pie">
        <button className="secundario" onClick={() => setVerLiquidadas(!verLiquidadas)}>
          {verLiquidadas ? 'Ocultar liquidadas' : 'Ver liquidadas'}
        </button>
        <button className="principal" onClick={() => setEditar({ tipo: 'tarjeta', frecuencia: 'mensual', activa: true })}>
          Agregar tarjeta o préstamo
        </button>
      </div>

      {editar && <EditarDeuda deuda={editar} movimientos={datos.movimientos} cerrar={() => setEditar(null)} />}
    </>
  );
}

function EditarDeuda({ deuda, movimientos, cerrar }) {
  const nueva = deuda.id == null;
  const saldoActual = nueva ? 0 : estadoDeuda(deuda, movimientos, hoy()).saldo;
  const [d, setD] = useState({ ...deuda, saldo: String(saldoActual) });
  const cambiar = (campo) => (e) => setD({ ...d, [campo]: e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    const saldo = Number(d.saldo) || 0;
    const { saldo: _, ...resto } = d;
    const registro = {
      ...resto,
      diaPago: Number(d.diaPago) || undefined,
      diaCorte: Number(d.diaCorte) || undefined,
      minimo: Number(d.minimo) || 0,
      pagoSinIntereses: Number(d.pagoSinIntereses) || 0,
    };
    if (nueva) {
      registro.saldoInicial = saldo;
      registro.fechaSaldo = hoy();
      await db.deudas.add(registro);
    } else {
      // Ajustar el saldo sin perder el historial: se mueve el saldo inicial por la diferencia.
      registro.saldoInicial = redondear((deuda.saldoInicial || 0) + (saldo - saldoActual));
      await db.deudas.put(registro);
    }
    cerrar();
  };

  return (
    <div className="fondo" onClick={cerrar}>
      <form className="hoja" onClick={(e) => e.stopPropagation()} onSubmit={guardar}>
        <div className="hoja-titulo">
          <h2>{nueva ? 'Nueva deuda' : d.nombre}</h2>
          <button type="button" className="icono" aria-label="Cerrar" onClick={cerrar}>✕</button>
        </div>
        <label>Nombre<input value={d.nombre || ''} onChange={cambiar('nombre')} required /></label>
        <div className="dos">
          <label>Tipo
            <select value={d.tipo} onChange={cambiar('tipo')}>
              <option value="tarjeta">Tarjeta</option>
              <option value="prestamo">Préstamo</option>
            </select>
          </label>
          <label>Frecuencia de pago
            <select value={d.frecuencia} onChange={cambiar('frecuencia')}>
              {Object.entries(FRECUENCIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
        {(d.frecuencia === 'mensual' || d.frecuencia === 'quincenal') && (
          <label>
            Día de pago {d.frecuencia === 'quincenal' && '(y 15 días después)'}
            <input type="number" min="1" max="31" inputMode="numeric" value={d.diaPago || ''} onChange={cambiar('diaPago')} />
          </label>
        )}
        {d.tipo === 'tarjeta' && (d.frecuencia === 'mensual' || d.frecuencia === 'quincenal') && (
          <label>
            Día de corte
            <input type="number" min="1" max="31" inputMode="numeric" value={d.diaCorte || ''} onChange={cambiar('diaCorte')} />
            <small>Si lo dejas vacío, el corte se toma 7 días antes del pago.</small>
          </label>
        )}
        {d.frecuencia === 'unico' && (
          <label>Fecha de pago<input type="date" value={d.fechaPago || ''} onChange={cambiar('fechaPago')} /></label>
        )}
        <label>Saldo actual<input type="number" step="0.01" inputMode="decimal" value={d.saldo} onChange={cambiar('saldo')} /></label>
        <div className="dos">
          <label>Pago mínimo<input type="number" step="0.01" inputMode="decimal" value={d.minimo ?? ''} onChange={cambiar('minimo')} /></label>
          <label>{d.tipo === 'tarjeta' ? 'Pago sin intereses' : 'Cuota'}<input type="number" step="0.01" inputMode="decimal" value={d.pagoSinIntereses ?? ''} onChange={cambiar('pagoSinIntereses')} /></label>
        </div>
        <label className="casilla">
          <input type="checkbox" checked={!d.activa} onChange={(e) => setD({ ...d, activa: !e.target.checked })} />
          Liquidada (ya no genera avisos)
        </label>
        <div className="acciones">
          <button type="submit" className="principal">Guardar</button>
        </div>
      </form>
    </div>
  );
}
