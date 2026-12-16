import { useState } from 'react';
import { pesos, rangoMes } from '../calc.js';
import { SelectorMes, Vacio } from '../comunes.jsx';
import { consejosDeHoy, entradasPorOrigen, salidasPorCategoria, ultimosMeses } from '../tablero.js';

const ICONO = { urgente: '!', alerta: '▲', bien: '✓', idea: '•' };
const ETIQUETA = { urgente: 'Urgente', alerta: 'Atención', bien: 'Bien', idea: 'Idea' };

// Barras horizontales de un solo color (magnitud), con el monto y el porcentaje escritos al lado.
function Barras({ filas, total, titulo }) {
  const [activa, setActiva] = useState(null);
  const max = Math.max(...filas.map((f) => f.monto), 1);
  return (
    <ul className="barras" aria-label={titulo}>
      {filas.map((f) => (
        <li key={f.nombre} className={activa === f.nombre ? 'activa' : ''} onClick={() => setActiva(activa === f.nombre ? null : f.nombre)}>
          <div className="fila">
            <span>{f.nombre}</span>
            <span className="cifra">{pesos(f.monto)} <small>{Math.round(f.pct * 100)}%</small></span>
          </div>
          <div className="pista"><div className="barra-dato" style={{ width: `${(f.monto / max) * 100}%` }} /></div>
        </li>
      ))}
      <li className="fila total-barras"><span>Total</span><strong>{pesos(total)}</strong></li>
    </ul>
  );
}

export default function Tablero({ datos, mes, setMes, fechaHoy }) {
  const { desde, hasta } = rangoMes(mes);
  const salidas = salidasPorCategoria(datos.movimientos, desde, hasta);
  const entradas = entradasPorOrigen(datos.movimientos, datos.clientes, desde, hasta);
  const diferencia = entradas.total - salidas.total;
  const meses = ultimosMeses(datos.movimientos, mes, 6);
  const maxMes = Math.max(...meses.flatMap((m) => [m.entro, m.salio]), 1);
  const consejos = consejosDeHoy(datos, fechaHoy);
  const [todos, setTodos] = useState(false);
  const visibles = todos ? consejos : consejos.slice(0, 5);

  return (
    <>
      <section className="tarjeta">
        <h2>Para mejorar hoy</h2>
        <ul className="consejos">
          {visibles.map((c, i) => (
            <li key={i} className={c.nivel}>
              <span className="icono-consejo" aria-label={ETIQUETA[c.nivel]}>{ICONO[c.nivel]}</span>
              <div>
                <strong>{c.titulo}</strong>
                <p>{c.texto}</p>
              </div>
            </li>
          ))}
        </ul>
        {consejos.length > 5 && <button className="secundario mas" onClick={() => setTodos(!todos)}>{todos ? 'Ver menos' : `Ver los ${consejos.length} consejos`}</button>}
      </section>

      <SelectorMes mes={mes} setMes={setMes} />

      <div className="cuadricula">
        <div className="dato"><span>Entró</span><strong>{pesos(entradas.total)}</strong></div>
        <div className="dato"><span>Salió</span><strong>{pesos(salidas.total)}</strong></div>
        <div className="dato">
          <span>{diferencia >= 0 ? 'Te quedó' : 'Te faltó'}</span>
          <strong className={diferencia < 0 ? 'negativo' : 'positivo'}>{pesos(Math.abs(diferencia))}</strong>
        </div>
      </div>

      <section className="tarjeta">
        <h2>¿A dónde se fue tu dinero?</h2>
        {salidas.filas.length ? <Barras filas={salidas.filas} total={salidas.total} titulo="Salidas por categoría" /> : <Vacio>Sin gastos este mes.</Vacio>}
        <small>Las compras con tarjeta no cuentan aquí: cuentan cuando pagas la tarjeta.</small>
      </section>

      <section className="tarjeta">
        <h2>¿De dónde vino?</h2>
        {entradas.filas.length ? <Barras filas={entradas.filas} total={entradas.total} titulo="Ingresos por origen" /> : <Vacio>Sin ingresos este mes.</Vacio>}
      </section>

      <section className="tarjeta">
        <h2>Últimos meses</h2>
        <div className="leyenda"><span><i className="muestra entro" />Entró</span><span><i className="muestra salio" />Salió</span></div>
        <table className="meses">
          <tbody>
            {meses.map((m) => (
              <tr key={m.nombre}>
                <th scope="row">{m.nombre.split(' ')[0].slice(0, 3)}</th>
                <td className="graf">
                  <div className="barra-dato entro" style={{ width: `${(m.entro / maxMes) * 100}%` }} title={`Entró ${pesos(m.entro)}`} />
                  <div className="barra-dato salio" style={{ width: `${(m.salio / maxMes) * 100}%` }} title={`Salió ${pesos(m.salio)}`} />
                </td>
                <td className={`dif ${m.diferencia < 0 ? 'negativo' : 'positivo'}`}>{m.diferencia < 0 ? '−' : '+'}{pesos(Math.abs(m.diferencia))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <small>El número es lo que entró menos lo que salió en cada mes.</small>
      </section>
    </>
  );
}
