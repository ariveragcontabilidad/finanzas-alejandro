import { useState } from 'react';
import { exportar, importar, reiniciar } from '../db.js';
import { hoy } from '../calc.js';
import { BotonConfirmar } from '../comunes.jsx';
import { generarICS } from '../avisos.js';
import { activar, permiso, probar } from '../notificaciones.js';

function bajarArchivo(contenido, tipo, nombre) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Ajustes({ datos }) {
  const [mensaje, setMensaje] = useState('');
  const [estadoPermiso, setEstadoPermiso] = useState(permiso());

  const descargar = async () => {
    bajarArchivo(JSON.stringify(await exportar(), null, 2), 'application/json', `finanzas-respaldo-${hoy()}.json`);
    setMensaje('Respaldo descargado.');
  };

  const activarAvisos = async () => {
    const r = await activar();
    setEstadoPermiso(permiso());
    setMensaje(r.mensaje);
  };

  const calendario = () => {
    bajarArchivo(generarICS(datos, hoy()), 'text/calendar', `finanzas-calendario-${hoy()}.ics`);
    setMensaje('Abre el archivo descargado y elige Google Calendar para importarlo.');
  };

  const subir = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    try {
      await importar(JSON.parse(await archivo.text()));
      setMensaje('Respaldo restaurado.');
    } catch (err) {
      setMensaje(`No se pudo restaurar: ${err.message}`);
    }
    e.target.value = '';
  };

  const empezarDeNuevo = async () => {
    await reiniciar();
    setMensaje('Datos reiniciados.');
  };

  return (
    <>
      <section className="tarjeta">
        <h2>Avisos</h2>
        <p>
          Te avisamos a las 9:00 el día del corte de cada tarjeta, 3 días antes y el día de cada pago, al día siguiente si
          no lo registraste, el día de cada pago fijo, a fin de mes si un cliente no te ha pagado y cada domingo con la semana que viene.
        </p>
        <div className="acciones">
          {estadoPermiso === 'granted' ? (
            <button className="secundario" onClick={() => probar().catch(() => setMensaje('No se pudo mostrar la prueba.'))}>Probar un aviso</button>
          ) : (
            <button className="principal" onClick={activarAvisos} disabled={estadoPermiso === 'no-soportado'}>Activar avisos</button>
          )}
        </div>
        {estadoPermiso === 'no-soportado' && <p className="nota">Este navegador no permite notificaciones. Instala la app desde Chrome para activarlas.</p>}
        {estadoPermiso === 'denied' && <p className="nota">Bloqueaste las notificaciones. Actívalas en Chrome → Configuración del sitio → Notificaciones.</p>}
      </section>
      <section className="tarjeta">
        <h2>Calendario</h2>
        <p>Agrega a tu Google Calendar los pagos y cortes de los próximos 3 meses, con alarma a las 9:00. Suenan aunque no abras la app. Repítelo cada mes para tener montos al día.</p>
        <div className="acciones">
          <button className="principal" onClick={calendario}>Agregar a mi calendario</button>
        </div>
      </section>
      <section className="tarjeta">
        <h2>Respaldo</h2>
        <p>Por ahora tus datos se guardan solo en este celular. Descarga un respaldo cada semana; cuando conectemos la nube se sincronizarán solos.</p>
        <div className="acciones">
          <button className="principal" onClick={descargar}>Descargar respaldo</button>
          <label className="boton secundario">
            Restaurar respaldo
            <input type="file" accept="application/json" hidden onChange={subir} />
          </label>
        </div>
      </section>
      <section className="tarjeta">
        <h2>Empezar de nuevo</h2>
        <p>Borra todo y vuelve a cargar tarjetas, préstamos, pagos fijos y clientes de tu esquema del 28 de octubre, más septiembre.</p>
        <BotonConfirmar alConfirmar={empezarDeNuevo} pregunta="Se borrará todo. Toca otra vez">Reiniciar datos</BotonConfirmar>
      </section>
      {mensaje && <p className="aviso-texto">{mensaje}</p>}
      <p className="version">Versión 0.5 · Registro por voz</p>
    </>
  );
}
