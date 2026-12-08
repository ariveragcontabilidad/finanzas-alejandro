import { useEffect, useRef, useState } from 'react';
import { db } from '../db.js';
import { hoy } from '../calc.js';
import { CATEGORIAS_GASTO, GRUPOS_CLIENTE } from '../seed.js';
import { BotonConfirmar, IconoMic } from '../comunes.jsx';
import { interpretar, resumenEntendido } from '../voz.js';

const Reconocimiento = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

const TIPOS = [
  { id: 'gasto', nombre: 'Gasto' },
  { id: 'ingreso', nombre: 'Ingreso' },
  { id: 'pago_deuda', nombre: 'Pago a deuda' },
];

const aNumero = (v) => (v === '' || v == null ? undefined : Number(v));

export default function Registrar({ datos, inicial, cerrar }) {
  const editando = inicial.id != null;
  const [m, setM] = useState({
    tipo: 'gasto',
    fecha: hoy(),
    monto: '',
    categoria: CATEGORIAS_GASTO[0],
    nota: '',
    ...inicial,
    monto: inicial.monto != null ? String(inicial.monto) : '',
  });
  const [error, setError] = useState('');
  const [entendido, setEntendido] = useState(null);
  const cambiar = (campo) => (e) => setM({ ...m, [campo]: e.target.value });

  const deudasActivas = datos.deudas.filter((d) => d.activa || d.id === Number(m.deudaId));
  const tarjetas = deudasActivas.filter((d) => d.tipo === 'tarjeta');
  const fijos = datos.fijos.filter((f) => f.activo || f.id === Number(m.fijoId));
  const clientes = datos.clientes.filter((c) => c.activo || c.id === Number(m.clienteId));

  const elegirFijo = (e) => {
    const id = aNumero(e.target.value);
    const f = fijos.find((x) => x.id === id);
    setM({ ...m, fijoId: id, categoria: f ? f.categoria : m.categoria, monto: f && !m.monto ? String(f.monto) : m.monto });
  };

  const aplicarDictado = (frase) => {
    if (!frase.trim()) return;
    const r = interpretar(frase, datos, hoy());
    const v = r.valores;
    setM({
      ...m,
      fijoId: undefined,
      deudaId: undefined,
      clienteId: undefined,
      categoria: CATEGORIAS_GASTO[0],
      ...v,
      monto: v.monto != null ? String(v.monto) : '',
    });
    setError('');
    setEntendido({ texto: resumenEntendido(r, datos), faltan: r.faltan });
  };

  const guardar = async (e) => {
    e.preventDefault();
    const monto = Number(m.monto);
    if (!(monto > 0)) return setError('Escribe un monto mayor a cero.');
    if (m.tipo === 'pago_deuda' && !m.deudaId) return setError('Elige a qué tarjeta o préstamo pagaste.');
    const registro = { fecha: m.fecha, tipo: m.tipo, monto, nota: m.nota || '' };
    if (m.tipo === 'gasto') {
      registro.categoria = m.categoria;
      registro.fijoId = aNumero(m.fijoId);
      registro.deudaId = aNumero(m.deudaId); // compra con tarjeta: sube la deuda
    }
    if (m.tipo === 'ingreso') {
      registro.categoria = 'Ingresos';
      registro.clienteId = aNumero(m.clienteId);
    }
    if (m.tipo === 'pago_deuda') {
      registro.categoria = 'Deudas';
      registro.deudaId = aNumero(m.deudaId);
    }
    if (editando) await db.movimientos.put({ ...registro, id: m.id });
    else await db.movimientos.add(registro);
    cerrar();
  };

  const borrar = async () => {
    await db.movimientos.delete(m.id);
    cerrar();
  };

  return (
    <div className="fondo" onClick={cerrar}>
      <form className="hoja" onClick={(e) => e.stopPropagation()} onSubmit={guardar}>
        <div className="hoja-titulo">
          <h2>{editando ? 'Editar movimiento' : 'Registrar'}</h2>
          <button type="button" className="icono" aria-label="Cerrar" onClick={cerrar}>✕</button>
        </div>

        {!editando && <Dictado alEntender={aplicarDictado} empezar={inicial.dictar} />}
        {entendido && (
          <p className={`entendido ${entendido.faltan.length ? 'incompleto' : ''}`}>
            Entendí: {entendido.texto}.{' '}
            {entendido.faltan.length ? `Falta: ${entendido.faltan.join(' y ')}. Complétalo abajo.` : 'Revisa y toca Guardar.'}
          </p>
        )}

        <div className="segmentos">
          {TIPOS.map((t) => (
            <button type="button" key={t.id} className={m.tipo === t.id ? 'activa' : ''} onClick={() => setM({ ...m, tipo: t.id })}>
              {t.nombre}
            </button>
          ))}
        </div>

        <label>
          Monto
          <input className="monto" type="number" inputMode="decimal" step="0.01" min="0" value={m.monto} onChange={cambiar('monto')} placeholder="0.00" />
        </label>

        {m.tipo === 'gasto' && (
          <>
            <label>
              Pago fijo (opcional)
              <select value={m.fijoId ?? ''} onChange={elegirFijo}>
                <option value="">Ninguno</option>
                {fijos.map((f) => <option key={f.id} value={f.id}>{f.nombre}</option>)}
              </select>
            </label>
            <label>
              Categoría
              <select value={m.categoria} onChange={cambiar('categoria')}>
                {CATEGORIAS_GASTO.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>
              ¿Con tarjeta de crédito?
              <select value={m.deudaId ?? ''} onChange={(e) => setM({ ...m, deudaId: aNumero(e.target.value) })}>
                <option value="">No, efectivo o débito</option>
                {tarjetas.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
              </select>
            </label>
          </>
        )}

        {m.tipo === 'ingreso' && (
          <label>
            Cliente o fuente
            <select value={m.clienteId ?? ''} onChange={(e) => setM({ ...m, clienteId: aNumero(e.target.value) })}>
              <option value="">Otro ingreso</option>
              {Object.entries(GRUPOS_CLIENTE).map(([g, nombre]) => (
                <optgroup key={g} label={nombre}>
                  {clientes.filter((c) => c.grupo === g).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
        )}

        {m.tipo === 'pago_deuda' && (
          <label>
            Tarjeta o préstamo
            <select value={m.deudaId ?? ''} onChange={(e) => setM({ ...m, deudaId: aNumero(e.target.value) })}>
              <option value="">Elige…</option>
              {deudasActivas.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
            </select>
          </label>
        )}

        <label>
          Fecha
          <input type="date" value={m.fecha} onChange={cambiar('fecha')} required />
        </label>
        <label>
          Nota
          <input type="text" value={m.nota} onChange={cambiar('nota')} placeholder="Opcional" />
        </label>

        {error && <p className="error">{error}</p>}
        <div className="acciones">
          {editando && <BotonConfirmar alConfirmar={borrar} pregunta="¿Borrar? Toca otra vez">Borrar</BotonConfirmar>}
          <button type="submit" className="principal">Guardar</button>
        </div>
      </form>
    </div>
  );
}

// Caja para dictar o escribir el movimiento como lo dirías. El micrófono usa el dictado de Chrome;
// si no está disponible, el micrófono del teclado del celular escribe en la misma caja.
function Dictado({ alEntender, empezar }) {
  const [texto, setTexto] = useState('');
  const [escuchando, setEscuchando] = useState(false);
  const [aviso, setAviso] = useState('');
  const rec = useRef(null);

  const escuchar = () => {
    if (!Reconocimiento) {
      setAviso('Toca la caja y usa el micrófono de tu teclado.');
      return;
    }
    if (escuchando) return rec.current?.stop();
    const r = new Reconocimiento();
    r.lang = 'es-MX';
    r.interimResults = true;
    r.onresult = (e) => {
      const frase = [...e.results].map((x) => x[0].transcript).join(' ');
      setTexto(frase);
      if (e.results[e.results.length - 1].isFinal) alEntender(frase);
    };
    r.onerror = (e) => setAviso(e.error === 'not-allowed' ? 'No hay permiso para el micrófono. Usa el micrófono de tu teclado.' : 'No te escuché bien. Intenta otra vez.');
    r.onend = () => setEscuchando(false);
    rec.current = r;
    setAviso('');
    setEscuchando(true);
    try {
      r.start();
    } catch {
      setEscuchando(false);
      setAviso('Toca la caja y usa el micrófono de tu teclado.');
    }
  };

  useEffect(() => {
    if (empezar) escuchar();
    return () => rec.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="dictado">
      <div className="dictado-fila">
        <input
          type="text"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              alEntender(texto);
            }
          }}
          placeholder="Ej.: gasté 485 de comida con la NU"
          aria-label="Dicta o escribe el movimiento"
        />
        <button type="button" className={`mic ${escuchando ? 'activo' : ''}`} onClick={escuchar} aria-label={escuchando ? 'Detener' : 'Dictar'}>
          {escuchando ? '■' : <IconoMic />}
        </button>
      </div>
      {texto && !escuchando && (
        <button type="button" className="chico secundario" onClick={() => alEntender(texto)}>Llenar con esto</button>
      )}
      {escuchando && <small>Escuchando… di el monto, qué fue y con qué pagaste.</small>}
      {aviso && <small>{aviso}</small>}
    </div>
  );
}
