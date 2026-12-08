import { useEffect, useState } from 'react';
import { moverMes, nombreMes } from './calc.js';

export function SelectorMes({ mes, setMes }) {
  return (
    <div className="selector-mes">
      <button className="icono" aria-label="Mes anterior" onClick={() => setMes(moverMes(mes, -1))}>‹</button>
      <span>{nombreMes(mes)}</span>
      <button className="icono" aria-label="Mes siguiente" onClick={() => setMes(moverMes(mes, 1))}>›</button>
    </div>
  );
}

// Barra de avance: valor sobre total, con color según nivel.
export function Avance({ valor, total, nivel }) {
  const pct = total > 0 ? Math.min(100, (valor / total) * 100) : 100;
  return (
    <div className="avance" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`relleno ${nivel || ''}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export const ETIQUETA_NIVEL = {
  ok: 'Cubierto',
  parcial: 'Mínimo cubierto',
  pendiente: 'Pendiente',
  vencido: 'Vencido',
  liquidada: 'Liquidada',
};

export function Vacio({ children }) {
  return <p className="vacio">{children}</p>;
}

// Botón que pide un segundo toque para confirmar (en lugar de confirm(), que no funciona en todos lados).
export function BotonConfirmar({ children, pregunta = '¿Seguro? Toca otra vez', alConfirmar, className = 'peligro', type = 'button' }) {
  const [armado, setArmado] = useState(false);
  useEffect(() => {
    if (!armado) return;
    const t = setTimeout(() => setArmado(false), 4000);
    return () => clearTimeout(t);
  }, [armado]);
  return (
    <button type={type} className={className} onClick={() => (armado ? (setArmado(false), alConfirmar()) : setArmado(true))}>
      {armado ? pregunta : children}
    </button>
  );
}

export function IconoMic() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
  );
}
