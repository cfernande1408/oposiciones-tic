import datos from '../data/sesiones.json';

export type Paso = {tipo: 'test' | 'examen' | 'repaso' | 'tarea'; texto: string; banco?: string};
export type SesionPlan = {fecha: string; titulo: string; pasos: Paso[]};
export type Hechos = Record<string, number>;

export const SESIONES = (datos as SesionPlan[]).slice().sort((a, b) => a.fecha.localeCompare(b.fecha));

const KEY = 'opos:sesiones:v1';

export const clavePaso = (s: SesionPlan, i: number) => `${s.fecha}#${i}`;

// Fecha local en formato AAAA-MM-DD (toISOString daría la fecha en UTC).
export function hoyLocal(d = new Date()): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

export function cargarHechos(): Hechos {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || '{}') ?? {};
  } catch {
    return {};
  }
}

export function marcarPaso(clave: string, hecho: boolean): Hechos {
  const h = cargarHechos();
  if (hecho) h[clave] = Date.now();
  else delete h[clave];
  try {
    window.localStorage.setItem(KEY, JSON.stringify(h));
  } catch {
    /* almacenamiento no disponible */
  }
  return h;
}

export const terminada = (s: SesionPlan, h: Hechos) => s.pasos.every((_, i) => h[clavePaso(s, i)] != null);

// La de hoy manda. Si hoy no hay o ya está hecha, la más antigua sin terminar.
export function elegirSesion(hoy: string, h: Hechos) {
  const deHoy = SESIONES.find((s) => s.fecha === hoy);
  const atrasadas = SESIONES.filter((s) => s.fecha < hoy && !terminada(s, h));
  const siguiente = SESIONES.find((s) => s.fecha > hoy);
  const actual = deHoy && !terminada(deHoy, h) ? deHoy : (atrasadas[0] ?? deHoy);
  return {actual, siguiente, atrasadas: atrasadas.filter((s) => s !== actual).length};
}
