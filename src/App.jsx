import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, iniciar } from './db.js';
import { hoy, mesDe } from './calc.js';
import { agenda } from './avisos.js';
import { guardarAgenda } from './notificaciones.js';
import Inicio from './pantallas/Inicio.jsx';
import Movimientos from './pantallas/Movimientos.jsx';
import Deudas from './pantallas/Deudas.jsx';
import Fijos from './pantallas/Fijos.jsx';
import Ingresos from './pantallas/Ingresos.jsx';
import Ajustes from './pantallas/Ajustes.jsx';
import Registrar from './pantallas/Registrar.jsx';
import Plan from './pantallas/Plan.jsx';
import Tablero from './pantallas/Tablero.jsx';
import { IconoMic } from './comunes.jsx';

const PESTANAS = [
  { id: 'inicio', nombre: 'Inicio', icono: '⌂' },
  { id: 'tablero', nombre: 'Tablero', icono: '▤' },
  { id: 'movimientos', nombre: 'Movs.', icono: '≡' },
  { id: 'plan', nombre: 'Plan', icono: '✓' },
  { id: 'deudas', nombre: 'Tarjetas', icono: '▭' },
  { id: 'fijos', nombre: 'Fijos', icono: '↻' },
  { id: 'ingresos', nombre: 'Ingresos', icono: '↓' },
];

function useDatos() {
  return useLiveQuery(async () => {
    const [movimientos, deudas, fijos, clientes] = await Promise.all([
      db.movimientos.toArray(),
      db.deudas.toArray(),
      db.fijos.toArray(),
      db.clientes.toArray(),
    ]);
    return { movimientos, deudas, fijos, clientes };
  });
}

export default function App() {
  const [pestana, setPestana] = useState('inicio');
  const [mes, setMes] = useState(() => mesDe(hoy()));
  const [formulario, setFormulario] = useState(null); // null = cerrado; objeto = valores iniciales
  const [ajustes, setAjustes] = useState(false);
  const [listo, setListo] = useState(false);
  const datos = useDatos();

  useEffect(() => {
    iniciar().finally(() => setListo(true));
  }, []);

  // Cada cambio en los datos recalcula los avisos de los próximos 60 días.
  useEffect(() => {
    if (listo && datos) guardarAgenda(agenda(datos, hoy()));
  }, [listo, datos]);

  if (!listo || !datos) return <div className="cargando">Cargando…</div>;

  const registrar = (inicial = {}) => setFormulario(inicial);
  const props = { datos, mes, setMes, registrar, fechaHoy: hoy() };
  const titulo = ajustes ? 'Ajustes' : pestana === 'movimientos' ? 'Movimientos' : PESTANAS.find((p) => p.id === pestana).nombre;

  return (
    <div className="app">
      <header className="barra">
        <h1>{titulo}</h1>
        <button className="icono" aria-label="Ajustes" onClick={() => setAjustes(!ajustes)}>
          {ajustes ? '✕' : '⚙'}
        </button>
      </header>

      <main className="contenido">
        {ajustes ? (
          <Ajustes datos={datos} />
        ) : (
          <>
            {pestana === 'inicio' && <Inicio {...props} irA={setPestana} />}
            {pestana === 'tablero' && <Tablero {...props} />}
            {pestana === 'movimientos' && <Movimientos {...props} />}
            {pestana === 'plan' && <Plan {...props} />}
            {pestana === 'deudas' && <Deudas {...props} />}
            {pestana === 'fijos' && <Fijos {...props} />}
            {pestana === 'ingresos' && <Ingresos {...props} />}
          </>
        )}
      </main>

      {!ajustes && (
        <>
          <button className="agregar voz" aria-label="Registrar por voz" onClick={() => registrar({ dictar: true })}>
            <IconoMic />
          </button>
          <button className="agregar" aria-label="Registrar movimiento" onClick={() => registrar()}>
            +
          </button>
        </>
      )}

      <nav className="pestanas">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            className={!ajustes && pestana === p.id ? 'activa' : ''}
            onClick={() => {
              setAjustes(false);
              setPestana(p.id);
            }}
          >
            <span className="simbolo">{p.icono}</span>
            {p.nombre}
          </button>
        ))}
      </nav>

      {formulario && <Registrar datos={datos} inicial={formulario} cerrar={() => setFormulario(null)} />}
    </div>
  );
}
