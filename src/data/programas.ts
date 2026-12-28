import type {Pregunta} from '../lib/quiz';
import {BLOQUES, TEMAS, TODOS_TEMAS} from './temas';

// Programa GSI de ingreso libre (BOE-A-2026-24839, anexo IX), con títulos resumidos.
// En los bancos se escribe como "gsi": "I.8". Dentro de la web cada tema es un número:
// bloque × 100 + tema (I.8 = 108, IV.16 = 416).
const TITULOS_GSI: Record<string, string[]> = {
  I: [
    'Constitución y Corona',
    'Cortes, TC y Defensor del Pueblo',
    'Gobierno',
    'Transparencia y Agenda 2030',
    'Igualdad, LGTBI, discapacidad y dependencia',
    'Sociedad de la información y firma electrónica',
    'Protección de datos y Reglamento de IA',
    'Leyes 39 y 40/2015 y EBEP',
    'Acceso electrónico, ENS y ENI',
    'Cooperación entre administraciones',
  ],
  II: [
    'Ordenadores y computación en la nube',
    'Sistemas operativos',
    'Lenguajes de programación',
    'Inteligencia de negocio, OLTP y OLAP',
    'Bases de datos relacionales y SQL',
    'Cliente-servidor y servicios web',
    'Contenedores y microservicios',
    'TCP/IP y OSI',
    'Lenguajes de marcado y de script',
    'Análisis de riesgos y MAGERIT',
    'Auditoría informática',
    'Atención al cliente, CRM e IVR',
    'Seguridad física y lógica, incidentes',
    'Software libre y licencias',
    'Alternativas y costes de proyectos',
    'Gestión documental y SEO',
    'Fundamentos de inteligencia artificial',
  ],
  III: [
    'Ciclo de vida de los sistemas',
    'Metodologías de desarrollo',
    'Requisitos',
    'Modelado y diseño de bases de datos',
    'Estructuras de datos y algoritmos',
    'Construcción, DevOps y documentación',
    'Pruebas',
    'Instalación, cambio y mantenimiento',
    'Orientación a objetos, UML y patrones',
    'Java EE / Jakarta EE',
    'Plataforma .NET',
    'Aplicaciones y servicios web',
    'Calidad del software',
    'Accesibilidad, usabilidad y UX',
    'Minería de datos, big data y NoSQL',
  ],
  IV: [
    'Administración del sistema operativo',
    'Administración de bases de datos',
    'Mantenimiento y copias de seguridad',
    'Configuración, monitorización y capacidad',
    'Almacenamiento',
    'CPD y continuidad',
    'Medios de transmisión y cableado',
    'Redes locales',
    'Administración de redes y SNMP',
    'Redes de área extensa',
    'Redes inalámbricas',
    'Seguridad en redes',
    'Internet e IoT',
    'Redes de nueva generación y VoIP',
    'Comunicaciones móviles y MDM',
    'Videoconferencia',
  ],
};

const ROMANOS = ['I', 'II', 'III', 'IV'];
const NOMBRE_BLOQUE: Record<string, string> = {
  I: 'Organización del Estado y administración electrónica',
  II: 'Tecnología básica',
  III: 'Desarrollo de sistemas',
  IV: 'Sistemas y comunicaciones',
};

export function numeroGsi(codigo?: string): number | null {
  const m = /^(I|II|III|IV)\.(\d{1,2})$/.exec((codigo ?? '').trim());
  if (!m) return null;
  const n = Number(m[2]);
  return n >= 1 && n <= TITULOS_GSI[m[1]].length ? (ROMANOS.indexOf(m[1]) + 1) * 100 + n : null;
}

export const codigoGsi = (n: number) => `${ROMANOS[Math.floor(n / 100) - 1]}.${n % 100}`;

const bloquesGsi = ROMANOS.map((r, i) => ({
  nombre: `Bloque ${r}: ${NOMBRE_BLOQUE[r]}`,
  temas: TITULOS_GSI[r].map((_, j) => (i + 1) * 100 + j + 1),
}));
const titulosGsi: Record<number, string> = {};
ROMANOS.forEach((r, i) => TITULOS_GSI[r].forEach((t, j) => (titulosGsi[(i + 1) * 100 + j + 1] = t)));

export type ProgramaId = 'gsi' | 'madrid';

export type Programa = {
  id: ProgramaId;
  nombre: string;
  detalle: string;
  titulos: Record<number, string>;
  bloques: {nombre: string; temas: number[]}[];
  todos: number[];
  atajos: [string, number[]][];
  codigo: (n: number) => string;
  leer: (texto: string) => number | null;
  temaDe: (p: Pregunta) => number | null;
};

const grupoI = BLOQUES[0].temas;

export const PROGRAMAS: Record<ProgramaId, Programa> = {
  gsi: {
    id: 'gsi',
    nombre: 'GSI (AGE)',
    detalle: '58 temas, convocatoria de 2026.',
    titulos: titulosGsi,
    bloques: bloquesGsi,
    todos: bloquesGsi.flatMap((b) => b.temas),
    atajos: ROMANOS.map((r, i) => [`Bloque ${r}`, bloquesGsi[i].temas]),
    codigo: codigoGsi,
    leer: (t) => numeroGsi(t),
    temaDe: (p) => numeroGsi(p.gsi),
  },
  madrid: {
    id: 'madrid',
    nombre: 'Ayto. de Madrid',
    detalle: '69 temas, Técnico/a Medio TIC.',
    titulos: TEMAS,
    bloques: BLOQUES,
    todos: TODOS_TEMAS,
    atajos: [
      ['Grupo I', grupoI],
      ['Grupo II', TODOS_TEMAS.filter((t) => !grupoI.includes(t))],
    ],
    codigo: String,
    leer: (t) => (TEMAS[Number(t)] ? Number(t) : null),
    temaDe: (p) => p.tema ?? null,
  },
};

// Título del tema de una pregunta: manda GSI si está etiquetada con ese programa.
export function etiquetaTema(p: Pregunta): string {
  const g = numeroGsi(p.gsi);
  if (g != null) return `${codigoGsi(g)}: ${titulosGsi[g]}`;
  if (p.tema == null) return 'Sin tema';
  return TEMAS[p.tema] ? `Tema ${p.tema}: ${TEMAS[p.tema]}` : `Tema ${p.tema}`;
}
