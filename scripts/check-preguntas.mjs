// Valida todos los bancos de /preguntas. Sale con código 1 si hay errores.
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const dir = new URL('../preguntas/', import.meta.url).pathname;
const ficheros = readdirSync(dir).filter((f) => f.endsWith('.json'));
const ids = new Map();
let errores = 0;
let total = 0;

const TEMAS_GSI = {I: 10, II: 17, III: 15, IV: 16};
const temaGsiValido = (codigo) => {
  const m = /^(I|II|III|IV)\.(\d{1,2})$/.exec(codigo);
  return !!m && Number(m[2]) >= 1 && Number(m[2]) <= TEMAS_GSI[m[1]];
};

const fallo = (f, msg) => {
  errores++;
  console.error(`✗ ${f}: ${msg}`);
};

for (const f of ficheros) {
  let data;
  try {
    data = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  } catch (e) {
    fallo(f, `JSON inválido (${e.message})`);
    continue;
  }
  const lista = Array.isArray(data) ? data : data.preguntas;
  if (!Array.isArray(lista)) {
    fallo(f, 'no tiene un array "preguntas"');
    continue;
  }
  lista.forEach((p, i) => {
    const ref = p.id ?? `#${i}`;
    if (!p.id) fallo(f, `pregunta ${ref} sin id`);
    else if (ids.has(p.id)) fallo(f, `id ${p.id} repetido (también en ${ids.get(p.id)})`);
    else ids.set(p.id, f);
    if (!p.enunciado) fallo(f, `${ref} sin enunciado`);
    if (p.teoria && (!p.teoria.texto || !p.teoria.fuente)) fallo(f, `${ref} tiene una teoría sin texto o sin fuente`);
    const tabla = p.teoria?.tabla;
    if (tabla && tabla.filas.some((x) => x.length !== tabla.columnas.length)) fallo(f, `${ref}: la tabla de teoría tiene filas con distinto número de columnas`);
    if (p.tema == null && !p.gsi) fallo(f, `${ref} necesita "tema" (Madrid) o "gsi"`);
    if (p.gsi && !temaGsiValido(p.gsi)) fallo(f, `${ref} tiene un tema GSI no válido: ${p.gsi}`);
    if (!Array.isArray(p.opciones) || p.opciones.length < 2) {
      fallo(f, `${ref} necesita al menos 2 opciones`);
      return;
    }
    const correctas = p.opciones.filter((o) => o.correcta === true).length;
    if (!p.anulada && correctas !== 1) fallo(f, `${ref} tiene ${correctas} correctas (debe ser 1)`);
    p.opciones.forEach((o, j) => {
      for (const k of ['texto', 'explicacion']) {
        if (!o[k]) fallo(f, `${ref} opción ${j + 1} sin "${k}"`);
      }
      if (typeof o.correcta !== 'boolean') fallo(f, `${ref} opción ${j + 1}: "correcta" debe ser true/false`);
    });
  });
  total += lista.length;
  console.log(`✓ ${f}: ${lista.length} preguntas`);
}

const sesiones = JSON.parse(readFileSync(new URL('../src/data/sesiones.json', import.meta.url), 'utf8'));
for (const s of sesiones) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.fecha)) fallo('sesiones.json', `fecha no válida: ${s.fecha}`);
  for (const p of s.pasos) {
    if (!['test', 'examen', 'repaso', 'tarea'].includes(p.tipo)) fallo('sesiones.json', `${s.fecha}: tipo no válido ${p.tipo}`);
    if (['test', 'examen'].includes(p.tipo) && !ficheros.includes(`${p.banco}.json`)) fallo('sesiones.json', `${s.fecha}: no existe el banco ${p.banco}`);
  }
}

if (errores) {
  console.error(`\n${errores} errores.`);
  process.exit(1);
}
console.log(`\nTodo correcto: ${total} preguntas en ${ficheros.length} ${ficheros.length === 1 ? "banco" : "bancos"}.`);
