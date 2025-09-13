const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const { applyFilter } = require('./lib/filterProcessor');

// --- INSTRUCCIONES ---
// 1. Guarda una imagen de prueba en la raíz del proyecto (ej: 'test-image.png').
// 2. Ejecuta el script desde la terminal:
//    node test-filters.js <nombre_de_tu_imagen> <nombre_del_filtro>
//
//    Ejemplo:
//    node test-filters.js test-image.png vintage
//    node test-filters.js my-pic.jpg manga_sunset
//
// 3. El resultado se guardará como 'test-output.png'.
// --------------------

const FILTERS = [
    // Filtros Simples
    'bw', 'grayscale', 'sepia', 'bright', 'contrast', 'saturar', 'desaturar',
    'invert', 'negativo', 'sharpen', 'solarize', 'gamma', 'vintage', 'cold',
    'warm', 'cartoon', 'red', 'green', 'blue', 'mirror', 'flip', 'edge', 'emboss',
    // Filtros con Parámetros (usan valores por defecto)
    'blur', 'pixel', 'rotate', 'frame', 'crop',
    // Filtros Estéticos
    'kawaii-saturado', 'zorra-saturada', 'glow-saturation', 'makima-red', 'vhs-porno',
    'soft-saturated', 'saturacion-vaporwave', 'wet-glow-saturation', 'chaos-saturation',
    'saturation-burn', 'cum-saturation', 'glitch-rgb', 'saturation', 'metallic-gloss',
    'femboy-noir-saturado', 'super-saturacion',
    // Filtros de Anime
    'anime-outline', 'vibrant-anime', 'ghibli-pastel', 'manga-dots', '90s-anime',
    'cyberpunk-neon', 'isekai-fantasy', 'magic-aura', 'lens-flare', 'speed-lines',
    'cel-shade', 'dark-abyss', 'shojo-sparkle', 'watercolor-anime',
    // Filtros de Colorización de Manga
    'manga_classic', 'manga_sunset', 'manga_neon', 'manga_ocean', 'manga_fire',
    'manga_forest', 'manga_retro',
    // Filtros de Tono Dual
    'manga_ember', 'manga_abyss',
    // Filtros de Textura
    'manga_paper', 'manga_halftone',
    // Filtros de Estilo "Dibujo"
    'manga_sketch', 'manga_ink',
    // Filtros de Ambiente y Efectos
    'manga_rain', 'manga_embers',
    // Filtros de Arte Gráfico
    'manga_glitch', 'manga_screenprint'
];

async function runTest() {
    const args = process.argv.slice(2);
    const inputImage = args[0];
    const filterName = args[1];
    const outputImage = 'test-output.png';

    if (!inputImage || !filterName) {
        console.error('❌ Error: Faltan argumentos.');
        console.log('Uso: node test-filters.js <imagen_entrada> <nombre_filtro>');
        console.log('\nFiltros disponibles:');
        console.log(FILTERS.join(', '));
        return;
    }

    if (!fs.existsSync(inputImage)) {
        console.error(`❌ Error: No se encuentra la imagen de entrada '${inputImage}'.`);
        return;
    }

    if (!FILTERS.includes(filterName)) {
        console.warn(`⚠️ Advertencia: El filtro '${filterName}' no está en la lista. Se intentará aplicar de todas formas.`);
    }

    console.log(`🚀 Aplicando filtro '${filterName}' a '${inputImage}'...`);

    try {
        const imgSharp = sharp(inputImage);
        const filteredSharp = await applyFilter(imgSharp, filterName);
        await filteredSharp.toFile(outputImage);
        console.log(`✅ ¡Éxito! Imagen guardada como '${outputImage}'.`);
    } catch (error) {
        console.error(`🔥 Ocurrió un error al aplicar el filtro:`);
        console.error(error);
    }
}

runTest();
