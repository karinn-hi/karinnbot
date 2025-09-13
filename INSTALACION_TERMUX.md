# Guía de Instalación en Termux

Esta guía contiene los pasos y dependencias necesarias para instalar y ejecutar este bot de WhatsApp en un entorno de Termux en Android.

## 1. Actualizar Repositorios de Termux

Abre Termux y ejecuta el siguiente comando para asegurar que todos los paquetes estén actualizados. Es un paso crucial para evitar errores de instalación.

```bash
pkg update && pkg upgrade -y
```

## 2. Instalar Dependencias del Sistema

El bot y sus librerías (especialmente Baileys y las de procesamiento de imágenes/stickers) necesitan varias herramientas a nivel de sistema. Instálalas con este único comando:

```bash
pkg install nodejs-lts ffmpeg libwebp imagemagick graphicsmagick -y
```

- `nodejs-lts`: Entorno para ejecutar el bot (versión de soporte a largo plazo, más estable).
- `ffmpeg`: Para procesar videos (stickers animados, conversión a mp3, etc.).
- `libwebp`: Para procesar imágenes en formato WebP (stickers).
- `imagemagick` y `graphicsmagick`: Herramientas avanzadas para manipulación de imágenes, usadas por varias librerías.

## 3. Instalar Dependencias del Bot (Node.js)

Una vez en la carpeta del bot, ejecuta `npm install`. Este comando leerá el archivo `package.json` y descargará todas las librerías de Node.js que el proyecto necesita.

```bash
npm install
```

**Nota:** Si durante este paso aparecen errores relacionados con `canvas` o `sharp`, es posible que necesites dependencias adicionales de compilación. Puedes intentar instalarlas con:
`pkg install build-essential libcairo2-dev libpango1.0-dev libjpeg-turbo-dev libgif-dev -y`
Y luego vuelve a ejecutar `npm install`.

## 4. Iniciar el Bot

Una vez que todas las dependencias estén instaladas, puedes iniciar el bot con:

```bash
node index.js
```

El código QR para vincular WhatsApp debería aparecer en la terminal. Si la terminal es muy pequeña, pellizca la pantalla hacia afuera para alejar el zoom y poder escanearlo completo.
