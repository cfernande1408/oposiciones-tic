import React, {useEffect, useState} from 'react';
import clsx from 'clsx';
import {BANCOS} from '../../data/bancos';
import {PROGRAMAS} from '../../data/programas';
import {MINUTOS_EXAMEN_GSI, barajar, montarExamenOficial, type Modo, type Pregunta, type Sesion, type Stats} from '../../lib/quiz';
import {
  cargarHechos,
  clavePaso,
  elegirSesion,
  hoyLocal,
  marcarPaso,
  terminada,
  type Hechos,
  type Paso,
  type SesionPlan,
} from '../../lib/sesiones';
import styles from './styles.module.css';

const fechaLarga = (f: string) =>
  new Date(`${f}T12:00:00`).toLocaleDateString('es-ES', {weekday: 'long', day: 'numeric', month: 'long'});

export default function SesionHoy({
  stats,
  crear,
  onEmpezar,
}: {
  stats: Stats;
  crear: (modo: Modo, preguntas: Pregunta[]) => Sesion;
  onEmpezar: (s: Sesion) => void;
}) {
  const [hoy, setHoy] = useState<string | null>(null);
  const [hechos, setHechos] = useState<Hechos>({});
  useEffect(() => {
    // La app instalada puede seguir abierta de un día para otro.
    const refrescar = () => {
      setHoy(hoyLocal());
      setHechos(cargarHechos());
    };
    refrescar();
    document.addEventListener('visibilitychange', refrescar);
    return () => document.removeEventListener('visibilitychange', refrescar);
  }, []);
  if (!hoy) return null;

  const falladas = BANCOS.filter((b) => !b.reservado)
    .flatMap((b) => b.preguntas)
    .filter((p) => !p.anulada && PROGRAMAS.gsi.temaDe(p) != null && stats[p.id]?.last === 'ko');
  const {actual, siguiente, atrasadas} = elegirSesion(hoy, hechos);

  const lanzar = (s: SesionPlan, i: number, paso: Paso) => {
    const banco = BANCOS.find((b) => b.id === paso.banco);
    const base = {titulo: s.titulo, paso: clavePaso(s, i)};
    if (paso.tipo === 'repaso') onEmpezar({...crear('estudio', barajar(falladas)), ...base, titulo: 'Repaso de falladas'});
    else if (!banco) return;
    else if (paso.tipo === 'examen')
      onEmpezar({
        ...crear('examen', montarExamenOficial(banco.preguntas)),
        ...base,
        limiteMs: MINUTOS_EXAMEN_GSI * 60_000,
      });
    else onEmpezar({...crear('estudio', barajar(banco.preguntas.filter((p) => !p.anulada))), ...base});
  };

  return (
    <section className={styles.hoy} aria-labelledby="hoy-titulo">
      <h2 id="hoy-titulo" className={styles.hoyTitulo}>
        Sesión de hoy
      </h2>
      {actual ? (
        <>
          <p className={styles.hoyTema}>{actual.titulo}</p>
          <p className={styles.tenue}>
            {actual.fecha === hoy ? fechaLarga(actual.fecha) : `Pendiente del ${fechaLarga(actual.fecha)}`}
            {atrasadas > 0 && `. ${atrasadas === 1 ? 'Tienes otra sesión' : `Tienes otras ${atrasadas} sesiones`} sin terminar`}
          </p>
          <ol className={styles.pasos}>
            {actual.pasos.map((paso, i) => {
              const clave = clavePaso(actual, i);
              const hecho = hechos[clave] != null;
              const sinFallos = paso.tipo === 'repaso' && falladas.length === 0;
              return (
                <li key={clave}>
                  <label className={clsx(styles.check, hecho && styles.pasoHecho)}>
                    <input
                      type="checkbox"
                      checked={hecho}
                      onChange={(e) => setHechos(marcarPaso(clave, e.target.checked))}
                    />
                    <span>{paso.texto}</span>
                  </label>
                  {paso.tipo !== 'tarea' &&
                    (sinFallos ? (
                      <span className={styles.tenue}>Ahora no tienes falladas</span>
                    ) : (
                      <button className={hecho ? styles.secundario : styles.primario} onClick={() => lanzar(actual, i, paso)}>
                        {hecho ? 'Repetir' : paso.tipo === 'repaso' ? `Repasar ${falladas.length}` : 'Empezar'}
                      </button>
                    ))}
                </li>
              );
            })}
          </ol>
          {terminada(actual, hechos) && <p className={styles.vgAcierto}>Sesión terminada.</p>}
        </>
      ) : (
        <p>No hay sesión preparada para hoy. Pídela en el chat del preparador.</p>
      )}
      {siguiente && (
        <p className={styles.tenue}>
          Siguiente preparada: {siguiente.titulo}, {fechaLarga(siguiente.fecha)}.
        </p>
      )}
    </section>
  );
}
