# Playwright Test para JavaScript

Esta adaptación lee `tests/poemas.json` y registra cada objeto como una prueba independiente. Comprueba los mismos campos que la batería Python y verifica el botón Limpiar. Cada prueba usa un contexto aislado de Playwright y Google Chrome instalado, sin acceder al perfil habitual.

Requisitos: Node.js y npm compatibles con Playwright Test, Python 3 y Google Chrome instalado. La configuración inicia un servidor local exclusivo en 127.0.0.1:18765. Si el puerto está ocupado, hay que liberarlo o cambiar tanto la URL como el comando de `playwright.config.js`.

Cuando se autorice instalar la dependencia desde la raíz del proyecto:

```sh
npm install
```

Para abrir la GUI y seleccionar casos individuales:

```sh
npm run test:ui
```

Para ejecutar toda la batería en terminal:

```sh
npm run test:interfaz
```

Para añadir casos, edita `tests/poemas.json` según el formato descrito en `tests/README.md`. El modo UI debe recargar la configuración o reiniciarse para descubrir cambios en los datos importados al iniciar.

La batería se verificó con Node 24.24.0, npm 11.21.3, Playwright Test 1.55.0 y Google Chrome 159.0.8154.113: pasaron los cuatro casos. Node y npm se prepararon en una carpeta local de trabajo, sin cambiar la configuración del sistema. Playwright recomienda su Chromium integrado para máxima compatibilidad; aquí se usa deliberadamente el Chrome instalado.
