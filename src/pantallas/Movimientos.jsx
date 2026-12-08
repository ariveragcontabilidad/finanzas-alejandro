import { useState } from 'react';
import { aFecha, DIAS_SEMANA, enRango, fechaCorta, pesos, rangoMes } from '../calc.js';
import { SelectorMes, Vacio } from '../comunes.jsx';

const FILTROS = [
  { id: 'todos', nombre: 'Todos' },
  { id: 'gasto', nombre: 'Gastos' },
  { id: 'ingreso', nombre: 'Ingresos' },
  { id: 'pago_deuda', nombre: 'Pagos a deudas' },
];

export default function Movimientos({ datos, mes, setMes, registrar }) {
  const [filtro, setFiltro] = useState('todos');
  const [buscar, setBuscar] = useState('');
  const [orden, setOrden] = useState('fecha');
  const { desde, hasta } = rangoMes(mes);
  const nombre = (lista, id) => lista.find((x) => x.id === id)?.nombre;

  const describir = (m) => {
    if (m.tipo === 'ingreso') return nombre(datos.clientes, m.clienteId) || 'Ingreso';
    if (m.tipo === 'pago_deuda') return `Pago ${nombre(datos.deudas, m.deudaId) || ''}`;
    return nombre(datos.fijos, m.fijoId) || (m.nota || '').split(',')[0] || m.categoria;
  };
  const detalle = (m) => {
    const partes = [];
    if (m.tipo === 'gasto') partes.push(m.categoria);
    if (m.tipo === 'gasto' && m.deudaId) partes.push(`con ${nombre(datos.deudas, m.deudaId)}`);
    const resto = m.nota && m.nota !== describir(m) ? m.nota.replace(`${describir(m)}, `, '') : '';
    if (resto) partes.push(resto);
    return partes.join(' · ');
  };

  const texto = buscar.trim().toLowerCase();
  const lista = datos.movimientos
    .filter((m) => enRango(m.fecha, desde, hasta))
    .filter((m) => filtro === 'todos' || m.tipo === filtro)
    .filter((m) => !texto || `${describir(m)} ${detalle(m)}`.toLowerCase().includes(texto))
    .sort((a, b) => (orden === 'monto' ? b.monto - a.monto : b.fecha.localeCompare(a.fecha) || b.id - a.id));

  const total = lista.reduce((s, m) => s + (m.tipo === 'ingreso' ? m.monto : -m.monto), 0);

  return (
    <>
      <SelectorMes mes={mes} setMes={setMes} />
      <div className="segmentos chicos">
        {FILTROS.map((f) => (
          <button key={f.id} className={filtro === f.id ? 'activa' : ''} onClick={() => setFiltro(f.id)}>{f.nombre}</button>
        ))}
      </div>
      <div className="buscador">
        <input type="search" placeholder="Buscar (Lugosa, gasolina, NU…)" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
        <select value={orden} onChange={(e) => setOrden(e.target.value)} aria-label="Ordenar">
          <option value="fecha">Por fecha</option>
          <option value="monto">Por monto</option>
        </select>
      </div>

      {lista.length === 0 && <Vacio>No hay movimientos con estos filtros.</Vacio>}
      {lista.length > 0 && (
        <p className="nota-total">
          {lista.length} movimientos · neto <strong className={total < 0 ? 'negativo' : 'positivo'}>{pesos(total)}</strong>
        </p>
      )}
      <ul className="lista">
        {lista.map((m) => (
          <li key={m.id} className="movimiento" onClick={() => registrar(m)}>
            <div>
              <strong>{describir(m)}</strong>
              <small>{DIAS_SEMANA[aFecha(m.fecha).getDay()].slice(0, 3)} {fechaCorta(m.fecha)}{detalle(m) ? ` · ${detalle(m)}` : ''}</small>
            </div>
            <strong className={m.tipo === 'ingreso' ? 'positivo' : ''}>
              {m.tipo === 'ingreso' ? '+' : '−'}{pesos(m.monto)}
            </strong>
          </li>
        ))}
      </ul>
    </>
  );
}
