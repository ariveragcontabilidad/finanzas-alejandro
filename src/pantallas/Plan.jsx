import { estadoDeuda, fechaCorta, pesos, redondear } from '../calc.js';
import { Avance } from '../comunes.jsx';
import { estadoPlan, fondoAhorro, gastosVariosQuincena, META, REGLAS, SUPUESTOS } from '../plan.js';

export default function Plan({ datos, registrar, fechaHoy }) {
  const quincenas = estadoPlan(datos);
  const deudaHoy = redondear(datos.deudas.filter((d) => d.activa).reduce((s, d) => s + Math.max(0, estadoDeuda(d, datos.movimientos, fechaHoy).saldo), 0));
  const faltaMeta = redondear(Math.max(0, deudaHoy - META.deuda));
  const varios = gastosVariosQuincena(datos.movimientos, fechaHoy);
  const fondo = fondoAhorro(datos);
  const actual = quincenas.find((q) => q.hasta >= fechaHoy && !q.completa) || quincenas.find((q) => q.hasta >= fechaHoy);

  return (
    <>
      <section className="tarjeta resumen">
        <div className="fila"><span>Deuda hoy</span><strong>{pesos(deudaHoy)}</strong></div>
        <div className="fila"><span>Meta al {fechaCorta(META.fecha)}</span><strong>{pesos(META.deuda)}</strong></div>
        <div className="fila total">
          <span>{faltaMeta > 0 ? 'Falta bajar' : 'Meta alcanzada'}</span>
          <strong className={faltaMeta > 0 ? '' : 'positivo'}>{pesos(faltaMeta)}</strong>
        </div>
      </section>

      <section className="tarjeta">
        <div className="fila">
          <strong>Fondo de emergencia</strong>
          <span>{pesos(fondo.juntado)} de {pesos(fondo.meta)}</span>
        </div>
        <Avance valor={fondo.juntado} total={fondo.meta} nivel={fondo.falta > 0 ? 'parcial' : 'ok'} />
        <small>{fondo.falta > 0 ? 'Guárdalo en una cuenta aparte, no en la de gastos. Solo para emergencias reales, no para pagar tarjetas.' : 'Meta del fondo alcanzada. Sigue apartando: la siguiente meta es un mes de gastos fijos.'}</small>
      </section>

      <section className="tarjeta">
        <div className="fila">
          <strong>Gastos varios esta quincena</strong>
          <span className={varios.queda < 0 ? 'negativo' : ''}>{pesos(varios.gastado)} de {pesos(varios.tope)}</span>
        </div>
        <Avance valor={varios.gastado} total={varios.tope} nivel={varios.queda < 0 ? 'vencido' : varios.queda < 500 ? 'parcial' : 'ok'} />
        <small>{varios.queda >= 0 ? `Te quedan ${pesos(varios.queda)} hasta el ${fechaCorta(varios.hasta)}.` : `Te pasaste por ${pesos(-varios.queda)}.`}</small>
      </section>

      {quincenas.map((q) => (
        <section key={q.fecha} className={`tarjeta quincena ${q === actual ? 'actual' : ''} ${q.completa ? 'hecha' : ''}`}>
          <div className="fila">
            <h2>{fechaCorta(q.fecha)}</h2>
            <span className={`etiqueta ${q.completa ? 'ok' : q.pagado > 0 ? 'parcial' : ''}`}>
              {q.completa ? 'Hecho' : q === actual ? 'Sigue' : q.fecha < fechaHoy ? 'Pendiente' : 'Próxima'}
            </span>
          </div>
          <small>Disponible {pesos(q.disponible)} · pagado {pesos(q.pagado)} de {pesos(q.planeado)}{q.nota ? ` · ${q.nota}` : ''}</small>
          {q.faltante > 0 && <p className="aviso-faltante">Faltan {pesos(q.faltante)}: deben salir del aguinaldo, comisiones del tío o cobros extra. Si no llegan, paga primero los préstamos y después los mínimos de tarjeta.</p>}
          <ul className="pagos-plan">
            {q.pagos.map((p, i) => (
              <li key={i} className={p.cubierto ? 'cubierto' : ''}>
                <span className="marca" aria-hidden="true">{p.cubierto ? '✓' : p.fijo ? '◇' : '○'}</span>
                <span className="concepto">
                  {p.fijo ? `Ahorro · ${p.fijo}` : p.deuda}
                  {p.nota && <small> · {p.nota}</small>}
                </span>
                <strong>{pesos(p.monto)}</strong>
                {!p.cubierto && (
                  <button className="chico" onClick={() => registrar(p.fijo
                    ? { tipo: 'gasto', fijoId: p.fijoId, categoria: 'Ahorro', monto: redondear(p.monto - p.pagado) }
                    : { tipo: 'pago_deuda', deudaId: p.deudaId, monto: redondear(p.monto - p.pagado) })}>
                    {p.fijo ? 'Apartar' : 'Pagar'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="tarjeta">
        <h2>Lo que tienes que hacer</h2>
        <ul className="reglas">
          {REGLAS.map((r) => <li key={r}>{r}</li>)}
        </ul>
        <small>{SUPUESTOS}</small>
      </section>
    </>
  );
}
