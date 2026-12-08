import { useState } from 'react';
import { db } from '../db.js';
import { DIAS_SEMANA, estadoFijo, fechaCorta, MESES, pesos, rangoMes, redondear } from '../calc.js';
import { Avance, SelectorMes } from '../comunes.jsx';
import { CATEGORIAS_GASTO } from '../seed.js';

const FRECUENCIAS = { semanal: 'Semanal', quincenal: 'Quincenal', mensual: 'Mensual', bimestral: 'Bimestral', unico: 'Una vez' };

function cuando(f) {
  if (f.frecuencia === 'semanal') return `Cada ${DIAS_SEMANA[f.dia].toLowerCase()}`;
  if (f.frecuencia === 'quincenal') return `Días ${f.dia} y ${Number(f.dia) + 15}`;
  if (f.frecuencia === 'mensual') return `Día ${f.dia}`;
  if (f.frecuencia === 'bimestral') return `Día ${f.dia}, cada 2 meses`;
  return f.fecha ? fechaCorta(f.fecha) : '';
}

export default function Fijos({ datos, mes, setMes, registrar }) {
  const [editar, setEditar] = useState(null);
  const { desde, hasta } = rangoMes(mes);
  const filas = datos.fijos
    .filter((f) => f.activo)
    .map((f) => ({ f, e: estadoFijo(f, datos.movimientos, desde, hasta) }))
    .filter(({ e }) => e.fechas.length > 0);
  const programado = redondear(filas.reduce((s, { e }) => s + e.programado, 0));
  const pagado = redondear(filas.reduce((s, { e }) => s + Math.min(e.pagado, e.programado), 0));

  return (
    <>
      <SelectorMes mes={mes} setMes={setMes} />
      <section className="tarjeta resumen">
        <div className="fila"><span>Programado del mes</span><strong>{pesos(programado)}</strong></div>
        <div className="fila"><span>Pagado</span><strong>{pesos(pagado)}</strong></div>
        <div className="fila total"><span>Falta</span><strong>{pesos(programado - pagado)}</strong></div>
        <Avance valor={pagado} total={programado} />
      </section>

      <ul className="lista">
        {filas.map(({ f, e }) => {
          const nivel = e.restante === 0 ? 'ok' : e.pagado > 0 ? 'parcial' : 'pendiente';
          return (
            <li key={f.id} className="fijo">
              <div className="fila">
                <button className="enlace" onClick={() => setEditar(f)}>
                  <strong>{f.nombre}</strong>
                  <small>
                    {cuando(f)} · {pesos(f.monto)}
                    {e.fechas.length > 1 ? ` × ${e.fechas.length} = ${pesos(e.programado)}` : ''}
                  </small>
                </button>
                {e.restante > 0 ? (
                  <button className="chico" onClick={() => registrar({ tipo: 'gasto', fijoId: f.id, categoria: f.categoria, monto: Math.min(f.monto, e.restante) })}>
                    Pagar
                  </button>
                ) : (
                  <span className="etiqueta ok">Pagado</span>
                )}
              </div>
              <Avance valor={e.pagado} total={e.programado} nivel={nivel} />
              {e.restante > 0 && e.pagado > 0 && <small className="parcial-texto">Llevas {pesos(e.pagado)}, faltan {pesos(e.restante)}</small>}
            </li>
          );
        })}
      </ul>

      <div className="acciones pie">
        <button className="principal" onClick={() => setEditar({ frecuencia: 'mensual', dia: 1, categoria: CATEGORIAS_GASTO[0], activo: true })}>
          Agregar pago fijo
        </button>
      </div>

      {editar && <EditarFijo fijo={editar} cerrar={() => setEditar(null)} />}
    </>
  );
}

function EditarFijo({ fijo, cerrar }) {
  const nuevo = fijo.id == null;
  const [f, setF] = useState({ ...fijo });
  const cambiar = (campo) => (e) => setF({ ...f, [campo]: e.target.value });

  const guardar = async (e) => {
    e.preventDefault();
    const registro = { ...f, monto: Number(f.monto) || 0, dia: Number(f.dia) || 0, mesInicio: Number(f.mesInicio) || 0 };
    if (nuevo) await db.fijos.add(registro);
    else await db.fijos.put(registro);
    cerrar();
  };

  return (
    <div className="fondo" onClick={cerrar}>
      <form className="hoja" onClick={(e) => e.stopPropagation()} onSubmit={guardar}>
        <div className="hoja-titulo">
          <h2>{nuevo ? 'Nuevo pago fijo' : f.nombre}</h2>
          <button type="button" className="icono" aria-label="Cerrar" onClick={cerrar}>✕</button>
        </div>
        <label>Nombre<input value={f.nombre || ''} onChange={cambiar('nombre')} required /></label>
        <div className="dos">
          <label>Monto por pago<input type="number" step="0.01" inputMode="decimal" value={f.monto ?? ''} onChange={cambiar('monto')} required /></label>
          <label>Categoría
            <select value={f.categoria} onChange={cambiar('categoria')}>
              {CATEGORIAS_GASTO.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <label>Frecuencia
          <select value={f.frecuencia} onChange={cambiar('frecuencia')}>
            {Object.entries(FRECUENCIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        {f.frecuencia === 'semanal' && (
          <label>Día de la semana
            <select value={f.dia} onChange={cambiar('dia')}>
              {DIAS_SEMANA.map((d, i) => <option key={d} value={i}>{d}</option>)}
            </select>
          </label>
        )}
        {['quincenal', 'mensual', 'bimestral'].includes(f.frecuencia) && (
          <label>Día del mes {f.frecuencia === 'quincenal' && '(y 15 días después)'}
            <input type="number" min="1" max="31" inputMode="numeric" value={f.dia ?? ''} onChange={cambiar('dia')} />
          </label>
        )}
        {f.frecuencia === 'bimestral' && (
          <label>Empieza en
            <select value={f.mesInicio ?? 0} onChange={cambiar('mesInicio')}>
              {MESES.map((m, i) => <option key={m} value={i}>{m}</option>)}
            </select>
          </label>
        )}
        {f.frecuencia === 'unico' && (
          <label>Fecha<input type="date" value={f.fecha || ''} onChange={cambiar('fecha')} /></label>
        )}
        <label className="casilla">
          <input type="checkbox" checked={!f.activo} onChange={(e) => setF({ ...f, activo: !e.target.checked })} />
          Ya no se paga (ocultar)
        </label>
        <div className="acciones"><button type="submit" className="principal">Guardar</button></div>
      </form>
    </div>
  );
}
