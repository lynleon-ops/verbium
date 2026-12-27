# Pruebas de Verbium

La batería de interfaz abre el Chrome instalado con un perfil temporal independiente, sirve el proyecto en un puerto local libre y elimina el perfil al terminar. Cada caso escribe el texto, pulsa Analizar, compara los resultados visibles y comprueba Limpiar. Un fallo muestra el nombre del caso y los valores esperados y observados. El proceso devuelve código 1 si algún caso falla.

## Preparación

Se necesita Python con el módulo `venv` y Google Chrome en `/Applications/Google Chrome.app`. Desde la raíz del proyecto:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-test.txt
```

## Ejecución

```sh
.venv/bin/python tests/interfaz.py
```

Para observar la prueba en Chrome, con dos segundos de pausa por caso:

```sh
.venv/bin/python tests/interfaz.py --visible --pausa 2
```

Las pruebas del motor anteriores se ejecutan por separado con `node tests/metric-regression.js`.

## Añadir casos

Edita `tests/poemas.json`, que contiene las referencias y es independiente de los resultados de la aplicación. Cada objeto tiene `nombre`, `texto` y un arreglo `versos` en el mismo orden que el poema. Cada verso requiere `medida` y puede incluir `acentos`, `division_contiene` y `ritmo_contiene`. El campo opcional `tabla_contiene` comprueba texto de la tabla detallada, por ejemplo `7+5`. Los acentos se numeran desde 1 y los saltos de verso se representan en JSON con `\n`.

Los valores deben revisarse con criterios métricos o una fuente de referencia. Una discrepancia requiere revisión: puede revelar un defecto, una lectura alternativa o una referencia incorrecta.

## Ejecución verificada

Con Verbium local v28.12, Python 3.9.6, Playwright 1.55.0 y Google Chrome 159.0.8154.113, los cuatro casos pasaron tanto sin ventana como en modo visible. También pasaron las pruebas del motor existentes.

La batería cubre los ejemplos guardados, no certifica la precisión general de la escansión. Compara la lectura principal que muestra la interfaz; no valida todas las lecturas alternativas ni otras versiones de Chrome. Playwright advierte que su compatibilidad más sólida es con el Chromium que distribuye, por lo que una actualización del Chrome instalado podría requerir actualizar Playwright.
