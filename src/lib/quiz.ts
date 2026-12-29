export type Opcion = {
  texto: string;
  correcta: boolean;
  explicacion: string;
  fuente: string;
};

// Resumen propio de la norma o del tema. Se ve al corregir, se acierte o se falle.
export type Teoria = {
  texto: string; // la idea o diferencia clave
  tabla?: {titulo?: string; columnas: string[]; filas: string[][]};
  trucos?: {titulo: string; texto: string}[];
  nota?: string;
  fuente: string;
  url?: string;
};
export type Pregunta = {
  id: string;
  numero?: number;
  tema?: number; // programa del Ayto. de Madrid
  gsi?: string; // programa GSI, p. ej. "I.8"
  origen?: string;
  verificada?: boolean;
  confianza?: 'alta' | 'media' | 'tribunal' | string;
  anulada?: boolean;
  enunciado: string;
  codigo?: string;
  contexto?: string;
  opciones: Opcion[];
  teoria?: Teoria;
  nota?: string;
  banco: string;
};

export type Banco = {
  id: string;
  titulo: string;
  oficial: boolean; // examen real completo, se puede hacer entero
  reservado: boolean; // guardado para el final: no entra en tests ni en simulacros
  ia: boolean; // preguntas generadas por IA; el resto son de exámenes reales
  practicaDesde?: string; // AAAA-MM-DD: hasta entonces solo se puede hacer entero
  preguntas: Pregunta[];
};

export type Modo = 'estudio' | 'examen';

export type Sesion = {
  modo: Modo;
  preguntas: Pregunta[];
  respuestas: (number | null)[];
  actual: number;
  inicio: number;
  limiteMs: number | null;
  fin: number | null;
  simulacro?: TipoSimulacro['id'];
  titulo?: string;
  paso?: string; // paso de la sesión de hoy que se marca al terminar
};

export const LETRAS = ['a', 'b', 'c', 'd', 'e'];

export const MINUTOS_EXAMEN_GSI = 100; // BOE-A-2026-24839, anexo IX

// Examen oficial en su orden. Cada anulada se sustituye por la siguiente reserva (101 en adelante).
export function montarExamenOficial(preguntas: Pregunta[]): Pregunta[] {
  const orden = [...preguntas].sort((a, b) => (a.numero ?? 0) - (b.numero ?? 0));
  const reservas = orden.filter((p) => (p.numero ?? 0) > 100 && !p.anulada);
  return orden
    .filter((p) => (p.numero ?? 0) <= 100)
    .map((p) => (p.anulada ? reservas.shift() : p))
    .filter((p): p is Pregunta => p != null);
}

// Resumen en texto para pegarlo en el chat del preparador.
export function resumenTexto(s: Sesion, titulo: string, etiqueta: (p: Pregunta) => string): string {
  const r = corregir(s);
  const num = (x: number) => x.toLocaleString('es-ES', {maximumFractionDigits: 2});
  const lineas = [
    `RESULTADO: ${titulo}`,
    `Fecha: ${new Date(s.fin ?? Date.now()).toLocaleDateString('es-ES')}. Tiempo: ${formatoTiempo((s.fin ?? Date.now()) - s.inicio)}`,
    `Aciertos ${r.aciertos}, errores ${r.errores}, en blanco ${r.blancos}. Netas ${num(r.netas)} de ${r.puntuables}`,
  ];
  const mal = s.preguntas
    .map((p, i) => ({p, i, m: s.respuestas[i]}))
    .filter(({p, m}) => !p.anulada && (m == null || !p.opciones[m]?.correcta));
  lineas.push('', mal.length ? 'Falladas y en blanco:' : 'Sin fallos.');
  mal.forEach(({p, i, m}) =>
    lineas.push(
      `${i + 1}. [${p.id}] ${etiqueta(p)} | marqué ${m == null ? 'nada' : LETRAS[m]}, correcta ${LETRAS[indiceCorrecta(p)]}`,
    ),
  );
  return lineas.join('\n');
}

// Programa Ayto. de Madrid: Grupo I = temas 1-14, Grupo II = 15-69.
export type Grupo = 'I' | 'II';
export function grupoDeTema(t?: number): Grupo | null {
  if (t == null) return null;
  return t <= 14 ? 'I' : 'II';
}

export type TipoSimulacro = {
  id: 'madrid' | 'gsi';
  titulo: string;
  descripcion: string;
  total: number;
  minutos: number;
  opciones: number;
  grupoI: number | null; // null = sin reparto por grupos
};

export const SIMULACROS: TipoSimulacro[] = [
  {
    id: 'madrid',
    titulo: 'Simulacro Ayto. Madrid',
    descripcion:
      '100 preguntas de 3 opciones con el reparto del examen real: 12 del Grupo I y 88 del Grupo II. 100 minutos.',
    total: 100,
    minutos: 100,
    opciones: 3,
    grupoI: 12, // 13 de 107 en el examen de 2025
  },
  {
    id: 'gsi',
    titulo: 'Simulacro GSI (AGE)',
    descripcion: '100 preguntas al azar de 4 opciones, sin las de exámenes reservados. 100 minutos.',
    total: 100,
    minutos: MINUTOS_EXAMEN_GSI,
    opciones: 4,
    grupoI: null,
  },
];

export function crearSimulacro(tipo: TipoSimulacro, todas: Pregunta[], rnd: <T>(a: T[]) => T[]): Pregunta[] {
  const validas = todas.filter((p) => !p.anulada && p.tema != null && p.opciones.length === tipo.opciones);
  const porTema = (a: Pregunta, b: Pregunta) => (a.tema ?? 0) - (b.tema ?? 0);
  if (tipo.grupoI == null) {
    return rnd(validas).slice(0, tipo.total).sort(porTema);
  }
  const g1 = rnd(validas.filter((p) => grupoDeTema(p.tema) === 'I'));
  const g2 = rnd(validas.filter((p) => grupoDeTema(p.tema) === 'II'));
  const n1 = Math.min(tipo.grupoI, g1.length);
  const n2 = Math.min(tipo.total - n1, g2.length);
  // Grupo I primero, como en el cuadernillo real; dentro de cada grupo, por tema.
  return [...g1.slice(0, n1).sort(porTema), ...g2.slice(0, n2).sort(porTema)];
}

export function indiceCorrecta(p: Pregunta): number {
  return p.opciones.findIndex((o) => o.correcta);
}

export function barajar<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type Resultado = {
  aciertos: number;
  errores: number;
  blancos: number;
  puntuables: number;
  netas: number;
  nota: number;
};

// Penalización: cada error resta 1/3 de acierto. Las anuladas no puntúan.
export function corregir(s: Sesion): Resultado {
  let aciertos = 0;
  let errores = 0;
  let blancos = 0;
  s.preguntas.forEach((p, i) => {
    if (p.anulada) return;
    const r = s.respuestas[i];
    if (r == null) blancos++;
    else if (p.opciones[r]?.correcta) aciertos++;
    else errores++;
  });
  const puntuables = aciertos + errores + blancos;
  const netas = aciertos - errores / 3;
  const nota = puntuables ? Math.max(0, netas) / puntuables * 10 : 0;
  return {aciertos, errores, blancos, puntuables, netas, nota};
}

export function corregirPorGrupo(s: Sesion): Record<Grupo, Resultado> {
  const out = {} as Record<Grupo, Resultado>;
  (['I', 'II'] as Grupo[]).forEach((g) => {
    const idx = s.preguntas.map((_, i) => i).filter((i) => grupoDeTema(s.preguntas[i].tema) === g);
    out[g] = corregir({...s, preguntas: idx.map((i) => s.preguntas[i]), respuestas: idx.map((i) => s.respuestas[i])});
  });
  return out;
}

export type EstadoCasilla = 'vacia' | 'marcada' | 'acierto' | 'error' | 'anulada';

export function estadoCasilla(s: Sesion, i: number, revelar: boolean): EstadoCasilla {
  const p = s.preguntas[i];
  const r = s.respuestas[i];
  if (r == null) return p.anulada && revelar ? 'anulada' : 'vacia';
  if (!revelar) return 'marcada';
  if (p.anulada) return 'anulada';
  return p.opciones[r]?.correcta ? 'acierto' : 'error';
}

// ---- Historial en el navegador (localStorage) ----

export type Stat = {ok: number; ko: number; last: 'ok' | 'ko'; ts: number};
export type Stats = Record<string, Stat>;
const KEY = 'opos:stats:v1';

export function cargarStats(): Stats {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

export function guardarStats(s: Stats): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* almacenamiento lleno o bloqueado: se ignora */
  }
}

export function anotar(stats: Stats, id: string, ok: boolean): Stats {
  const prev = stats[id] ?? {ok: 0, ko: 0, last: 'ok', ts: 0};
  return {
    ...stats,
    [id]: {
      ok: prev.ok + (ok ? 1 : 0),
      ko: prev.ko + (ok ? 0 : 1),
      last: ok ? 'ok' : 'ko',
      ts: Date.now(),
    },
  };
}

export function formatoTiempo(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
