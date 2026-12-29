# Oposiciones TIC

Web de tests estilo Daypo para preparar Técnico/a Medio TIC (Ayto. de Madrid) y GSI A2.

https://cfernande1408.github.io/oposiciones-tic/

## Desarrollo

```bash
npm ci
npm start        # http://localhost:3000/oposiciones-tic/
npm run build    # comprueba que compila antes de hacer push
npm run check:preguntas
```

## Añadir preguntas

Deja un `.json` en `preguntas/` y aparece solo en la web. Formato:

```json
{
  "meta": {"id": "mi-banco", "titulo": "Nombre visible"},
  "preguntas": [
    {
      "id": "mi-banco-001",
      "tema": 22,
      "verificada": false,
      "confianza": "alta",
      "anulada": false,
      "enunciado": "...",
      "opciones": [
        {"texto": "...", "correcta": true, "explicacion": "...", "fuente": "Ley 39/2015 art. 63.1"},
        {"texto": "...", "correcta": false, "explicacion": "...", "fuente": "..."},
        {"texto": "...", "correcta": false, "explicacion": "...", "fuente": "..."}
      ],
      "nota": "opcional"
    }
  ]
}
```

Cada pregunta lleva `tema` (número del programa de Madrid), `gsi` (tema de GSI, por ejemplo `"I.8"`) o los dos.

`teoria` es opcional: `texto` (la idea clave) y `fuente`, más `tabla` (`columnas` y `filas`), `trucos` (`titulo` y `texto`), `nota` y `url` si aportan. Sale debajo de las opciones al corregir. El texto es un resumen propio, no una copia de los apuntes.

En `meta` se puede añadir:

- `"oficial": true`: examen real completo. Se puede hacer entero, en 100 minutos y con las anuladas sustituidas por reservas.
- `"ia": true`: preguntas generadas por IA. Salen con su etiqueta y en el filtro «Generadas por IA». Sin esta marca se consideran de examen real.
- `"practicaDesde": "2027-01-04"`: hasta esa fecha el banco no entra en prácticas, solo se puede hacer como examen completo.
- `"reservado": true`: se guarda para los simulacros finales y no sale en ningún otro test.

`src/data/sesiones.json` define la «Sesión de hoy»: fecha, título y pasos (`test`, `examen`, `repaso` o `tarea`).

Enlaces directos a un test: `?temas=I.8&n=10` (GSI) o `?temas=9,10&n=30` (Madrid).

Los `id` deben ser únicos entre todos los bancos. `npm run check:preguntas` valida el formato.

## Apuntes

Ficheros Markdown en `docs/`. Se publican en `/apuntes`.

## App en el móvil (PWA)

Abre la web en el móvil y elige «Añadir a pantalla de inicio» (Chrome: menú ⋮ → Instalar app; Safari: Compartir → Añadir a pantalla de inicio). Funciona sin conexión.

Para probar el modo sin conexión en local no sirve `npm run serve` (redirige `sw.js` y el navegador rechaza el service worker). Usa un servidor estático:

```bash
npm run build
mkdir -p /tmp/www && ln -sfn "$PWD/build" /tmp/www/oposiciones-tic
python3 -m http.server 3000 -d /tmp/www
# http://localhost:3000/oposiciones-tic/?offlineMode=true
```
