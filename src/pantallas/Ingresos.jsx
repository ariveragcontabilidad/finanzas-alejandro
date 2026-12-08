import { useState } from 'react';
import { db } from '../db.js';
import { estadoCliente, pesos, rangoMes, redondear } from '../calc.js';
import { SelectorMes } from '../comunes.jsx';
import { GRUPOS_CLIENTE } from '../seed.js';

export default function Ingresos({ datos, mes, setMes, registrar }) {
  const [editar, setEditar] = useState(null);
  const { desde, hasta } = rangoMes(mes);
  const filas = datos.clientes.filter((c) => c.activo).map((c) => ({ c, e: estadoCliente(c, datos.movimientos, desde, hasta) }));
  const suma = (campo) => redondear(filas.reduce((s, { e }) => s + e[campo], 0));
  const sinCliente = redondear(
    datos.movimientos.filter((m) => m.tipo === 'ingreso' && !m.clienteId && m.fecha >= desde && m.fecha <= hasta).reduce((s, m) => s + m.monto, 0),
  );

  return (
    <>
      <SelectorMes mes={mes} setMes={setMes} />
      <section className="tarjeta resumen">
        <div className="fila"><span>Esperado</span><strong>{pesos(suma('esperado'))}</strong></div>
        <div className="fila"><span>Recibido</span><strong className="positivo">{pesos(suma('recibido') + sinCliente)}</strong></div>
        <div className="fila total"><span>Por recibir</span><strong>{pesos(suma('porRecibir'))}</strong></div>
      </section>

      {Object.entries(GRUPOS_CLIENTE).map(([grupo, titulo]) => {
        const delGrupo = filas
          .filter(({ c }) => c.grupo === grupo)
          .sort((a, b) => b.e.porRecibir - a.e.porRecibir || b.e.recibido - a.e.recibido);
        if (delGrupo.length === 0) return null;
        const recibido = redondear(delGrupo.reduce((s, { e }) => s + e.recibido, 0));
        return (
          <section key={grupo}>
            <h2>{titulo} <small>{pesos(recibido)}</small></h2>
            <ul className="lista">
              {delGrupo.map(({ c, e }) => (
                <li key={c.id} className="cliente">
                  <button className="enlace" onClick={() => setEditar(c)}>
                    <strong>{c.nombre}</strong>
                    <small>
                      {e.esperado > 0 ? `Esperado ${pesos(e.esperado)} · recibido ${pesos(e.recibido)}` : `Recibido ${pesos(e.recibido)}`}
                      {e.anticipo > 0 && ` · anticipo ${pesos(e.anticipo)}`}
                    </small>
                  </button>
                  {e.porRecibir > 0 ? (
                    <div className="derecha">
                      <strong>{pesos(e.porRecibir)}</strong>
                      <button className="chico" onClick={() => registrar({ tipo: 'ingreso', clienteId: c.id, monto: e.porRecibir })}>Cobrar</button>
                    </div>
                  ) : (
                    <button className="chico secundario" onClick={() => registrar({ tipo: 'ingreso', clienteId: c.id })}>+ Cobro</button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <div className="acciones pie">
        <button className="principal" onClick={() => setEditar({ grupo: 'alejandro', esperado: 0, activo: true })}>Agregar cliente</button>
      </div>

      {editar && <EditarCliente cliente={editar} cerrar={() => setEditar(null)} />}
    </>
  );
}

function EditarCliente({ cliente, cerrar }) {
  const nuevo = cliente.id == null;
  const [c, setC] = useState({ ...cliente });
  const cambiar = (campo) => (e) => setC({ ...c, [campo]: e.target.value });
  const guardar = async (e) => {
    e.preventDefault();
    const registro = { ...c, esperado: Number(c.esperado) || 0 };
    if (nuevo) await db.clientes.add(registro);
    else await db.clientes.put(registro);
    cerrar();
  };
  return (
    <div className="fondo" onClick={cerrar}>
      <form className="hoja" onClick={(e) => e.stopPropagation()} onSubmit={guardar}>
        <div className="hoja-titulo">
          <h2>{nuevo ? 'Nuevo cliente' : c.nombre}</h2>
          <button type="button" className="icono" aria-label="Cerrar" onClick={cerrar}>✕</button>
        </div>
        <label>Nombre<input value={c.nombre || ''} onChange={cambiar('nombre')} required /></label>
        <div className="dos">
          <label>Grupo
            <select value={c.grupo} onChange={cambiar('grupo')}>
              {Object.entries(GRUPOS_CLIENTE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Esperado al mes<input type="number" step="0.01" inputMode="decimal" value={c.esperado ?? ''} onChange={cambiar('esperado')} /></label>
        </div>
        <small>Deja el esperado en 0 para comisiones que cambian cada mes.</small>
        <label className="casilla">
          <input type="checkbox" checked={!c.activo} onChange={(e) => setC({ ...c, activo: !e.target.checked })} />
          Ya no es cliente (ocultar)
        </label>
        <div className="acciones"><button type="submit" className="principal">Guardar</button></div>
      </form>
    </div>
  );
}
