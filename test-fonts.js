const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const fontsDir = './fonts';
const outputDir = './font-tests'; // Guardaremos las imágenes en una nueva carpeta

// --- Lógica del Script ---

// 1. Asegurarse de que el directorio de salida exista
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir);
  console.log(`Carpeta de salida creada en: ${outputDir}`);
}

// 2. Encontrar todos los archivos de fuentes
if (!fs.existsSync(fontsDir)) {
  console.error(`La carpeta '${fontsDir}' no existe. Por favor, créala y descarga las fuentes allí.`);
  process.exit(1);
}

const fontFiles = fs.readdirSync(fontsDir).filter(file => {
  const ext = path.extname(file).toLowerCase();
  return ext === '.ttf' || ext === '.otf';
});

if (fontFiles.length === 0) {
  console.log(`No se encontraron archivos de fuente (.ttf, .otf) en la carpeta '${fontsDir}'.`);
  process.exit(0);
}

console.log(`Encontradas ${fontFiles.length} fuentes. Generando imágenes de prueba...`);

// 3. Función para generar una imagen por cada fuente
const generateTestImage = async (fontFile) => {
  const fontFamily = path.basename(fontFile, path.extname(fontFile));
  const fontPath = path.resolve(fontsDir, fontFile); // Usar ruta absoluta para el SVG
  const outputPath = path.join(outputDir, `test-${fontFamily}.png`);

  // SVG que define y usa la fuente. La clave es usar la ruta absoluta.
  const svgText = `
  <svg width="512" height="200">
    <defs>
      <style type="text/css">
        @font-face {
          font-family: '${fontFamily}';
          src: url('file://${fontPath}');
        }
      </style>
    </defs>
    <rect width="100%" height="100%" fill="#1a1a1a"/>
    <text x="50%" y="50%" dy=".35em" text-anchor="middle" style="font-family: '${fontFamily}'; font-size: 48px; fill: #ffffff;">
      ${fontFamily}
    </text>
  </svg>`;

  const svgBuffer = Buffer.from(svgText);

  try {
    await sharp(svgBuffer).toFile(outputPath);
    console.log(`- [ÉXITO] Generada: ${outputPath}`);
  } catch (err) {
    console.error(`- [ERROR] No se pudo generar la imagen para ${fontFile}:`, err.message);
  }
};

// 4. Procesar todas las fuentes en paralelo
Promise.all(fontFiles.map(generateTestImage)).then(() => {
  console.log(`\nProceso completado. Revisa las imágenes en la carpeta "${outputDir}".`);
});