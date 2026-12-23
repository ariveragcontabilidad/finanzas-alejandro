import { estadoCliente, estadoDeuda, estadoFijo, fechaCorta, pesos, proximosPagos, rangoMes, redondear, resumenMes } from '../calc.js';
import { useState } from 'react';
import { SelectorMes, Vacio } from '../comunes.jsx';
import { estadoPlan } from '../plan.js';

const MOSTRAR = 6;

export default function Inicio({ datos, mes, setMes, registrar, fechaHoy, irA }) {
  const { desde, hasta } = rangoMes(mes);
  const { movimientos, deudas, fijos, clientes } = datos;
  const r = resumenMes(movimientos, desde, hasta);
  const gastosFijos = redondear(
    movimientos.filter((m) => m.tipo === 'gasto' && m.fijoId && m.fecha >= desde && m.fecha <= hasta).reduce((s, m) => s + m.monto, 0),
  );
  const deudaTotal = redondear(deudas.filter((d) => d.activa).reduce((s, d) => s + Math.max(0, estadoDeuda(d, movimientos, fechaHoy).saldo), 0));
  const fijosMes = fijos.filter((f) => f.activo).map((f) => estadoFijo(f, movimientos, desde, hasta));
  const fijosProgramado = redondear(fijosMes.reduce((s, e) => s + e.programado, 0));
  const fijosRestante = redondear(fijosMes.reduce((s, e) => s + e.restante, 0));
  const porCobrar = redondear(
    clientes.filter((c) => c.activo).reduce((s, c) => s + estadoCliente(c, movimientos, desde, hasta).porRecibir, 0),
  );
  const avisos = proximosPagos(datos, fechaHoy, 7);
  const [todos, setTodos] = useState(false);
  const siguiente = estadoPlan(datos).find((q) => !q.completa && q.hasta >= fechaHoy);
  const visibles = todos ? avisos : avisos.slice(0, MOSTRAR);

  const pagar = (a) => {
    if (a.tipo === 'deuda') registrar({ tipo: 'pago_deuda', deudaId: a.id, monto: a.monto });
    if (a.tipo === 'fijo') {
      const f = fijos.find((x) => x.id === a.id);
      registrar({ tipo: 'gasto', fijoId: a.id, categoria: f?.categoria, monto: a.monto });
    }
  };

  return (
    <>
      <SelectorMes mes={mes} setMes={setMes} />

      <section className="tarjeta resumen">
        <div className="fila">
          <span>Recibido</span>
          <strong className="positivo">{pesos(r.ingresos)}</strong>
        </div>
        <div className="fila">
          <span>Pagado</span>
          <strong>{pesos(r.gastos + r.pagosDeuda)}</strong>
        </div>
        <div className="fila sub">
          <span>Pagos fijos</span>
          <span>{pesos(gastosFijos)}</span>
        </div>
        <div className="fila sub">
          <span>Gastos varios</span>
          <span>{pesos(r.gastos - gastosFijos)}</span>
        </div>
        <div className="fila sub">
          <span>Tarjetas y préstamos</span>
          <span>{pesos(r.pagosDeuda)}</span>
        </div>
        <div className="fila total">
          <span>Diferencia</span>
          <strong className={r.balance < 0 ? 'negativo' : 'positivo'}>{pesos(r.balance)}</strong>
        </div>
      </section>

      <div className="cuadricula">
        <button className="dato" onClick={() => irA('deudas')}>
          <span>Deuda total</span>
          <strong>{pesos(deudaTotal)}</strong>
          <small>solo tarjetas y préstamos</small>
        </button>
        <button className="dato" onClick={() => irA('fijos')}>
          <span>Gastos fijos</span>
          <strong>{pesos(fijosProgramado)}</strong>
          <small>faltan {pesos(fijosRestante)}</small>
        </button>
        <button className="dato" onClick={() => irA('ingresos')}>
          <span>Por cobrar</span>
          <strong>{pesos(porCobrar)}</strong>
          <small>de tus clientes</small>
        </button>
      </div>

      {siguiente && (
        <button className="tarjeta plan-siguiente" onClick={() => irA('plan')}>
          <span>Plan de pagos · {fechaCorta(siguiente.fecha)}</span>
          <strong>{pesos(siguiente.planeado - siguiente.pagado + siguiente.fijosFalta)} por pagar</strong>
          <small>{[...siguiente.pagos.filter((p) => !p.cubierto).map((p) => p.nombre), ...(siguiente.fijosFalta > 0 ? ['pagos fijos'] : [])].join(', ')}</small>
        </button>
      )}

      <h2>Próximos 7 días</h2>
      {avisos.length === 0 && <Vacio>No tienes pagos pendientes esta semana.</Vacio>}
      <ul className="lista">
        {visibles.map((a) => (
          <li key={`${a.tipo}-${a.id}-${a.fecha}`} className={a.vencido ? 'aviso vencido' : 'aviso'}>
            <div>
              <strong>{a.nombre}</strong>
              <small>
                {a.tipo === 'corte'
                  ? `Corte ${fechaCorta(a.fecha)}: actualiza mínimo y pago sin intereses`
                  : `${a.vencido ? 'Venció' : 'Vence'} ${fechaCorta(a.fecha)}${a.minimo ? ` · mínimo ${pesos(a.minimo)}` : ''}`}
              </small>
            </div>
            {a.tipo === 'corte' ? (
              <button className="chico secundario" onClick={() => irA('deudas')}>Ver</button>
            ) : (
              <div className="derecha">
                <strong>{pesos(a.monto)}</strong>
                <button className="chico" onClick={() => pagar(a)}>Pagar</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {avisos.length > MOSTRAR && (
        <button className="secundario mas" onClick={() => setTodos(!todos)}>
          {todos ? 'Ver menos' : `Ver los ${avisos.length} pendientes`}
        </button>
      )}
    </>
  );
}
