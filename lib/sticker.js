// lib/sticker.js
// Utilidad para crear stickers a partir de imágenes o GIFs/MP4
const { exec } = require('child_process');
const fs = require('fs').promises; // Usar la versión de promesas de fs
const path = require('path');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const sharp = require('sharp'); // Para stickers estáticos
const { Sticker, StickerTypes } = require('wa-sticker-formatter'); // Para stickers estáticos
const ffmpeg = require('fluent-ffmpeg'); // Para stickers animados

// Marca de agua FIJA para stickers estáticos
const WATERMARK_FIXED = 'karinn_icee';

/**
 * Descarga una imagen o gif de una URL y la convierte en sticker webp.
 * @param {boolean} isImage - true para imagen, false para gif/video.
 * @param {string} url - URL del recurso.
 * @param {string} packname - Nombre del pack.
 * @param {string} author - Autor.
 * @returns {Promise<Buffer>} - Buffer del sticker webp.
 */
async function createStickerFromUrl(isImage, url, packname = '', author = '') {
  const tempId = uuidv4();
  const inputPath = path.join(__dirname, `../temp/${tempId}${isImage ? '.jpg' : '.mp4'}`);
  const outputPath = path.join(__dirname, `../temp/${tempId}.webp`);

  try {
    const response = await axios({ url, responseType: 'arraybuffer' });
    await fs.mkdir(path.dirname(inputPath), { recursive: true });
    await fs.writeFile(inputPath, response.data);

    return await new Promise((resolve, reject) => {
      const crop = isImage ? 'crop=in_w:in_w' : 'crop=in_w:in_w';
      const scale = isImage ? '512:512' : '320:320';
      const watermark = author ? `,drawtext=text='${author.replace(/:/g, '\:').replace(/'/g, "' ")}':fontcolor=white:fontsize=32:box=1:boxcolor=black@0.5:boxborderw=5:x=(w-text_w)/2:y=h-text_h-20` : '';
      const vf = isImage
        ? `scale=${scale},${crop},format=rgba${watermark}`
        : `scale=${scale},${crop},format=rgba,fps=10${watermark}`;
      const cmd = isImage
        ? `ffmpeg -y -i "${inputPath}" -vf "${vf}" -vcodec libwebp -lossless 1 -qscale 80 -preset default -an -vsync 0 -s 512:512 "${outputPath}"`
        : `ffmpeg -y -i "${inputPath}" -vf "${vf}" -vcodec libwebp -loop 0 -an -vsync 0 -s 320:320 -preset default -qscale 80 "${outputPath}"`;

      exec(cmd, async (err) => {
        if (err) return reject(err);
        const stickerBuffer = await fs.readFile(outputPath);
        resolve(stickerBuffer);
      });
    });
  } finally {
    // Limpieza garantizada
    try { await fs.unlink(inputPath); } catch (e) { /* Ignorar si no existe */ }
    try { await fs.unlink(outputPath); } catch (e) { /* Ignorar si no existe */ }
  }
}

/**
 * Crea un sticker estático a partir de un buffer de imagen.
 * Aplica recorte cuadrado, redimensionamiento y una marca de agua fija.
 * @param {Buffer} imageBuffer - Buffer de la imagen.
 * @param {string} packname - Nombre del pack.
 * @param {string} author - Autor.
 * @returns {Promise<Buffer>} - Buffer del sticker webp.
 */
async function createStaticSticker(imageBuffer, packname = 'ConnorBot', author = WATERMARK_FIXED) {
  const meta = await sharp(imageBuffer).metadata();
  const size = Math.min(meta.width, meta.height);
  const left = Math.floor((meta.width - size) / 2);
  const top = Math.floor((meta.height - size) / 2);

  const squareBuffer = await sharp(imageBuffer)
    .extract({ left, top, width: size, height: size })
    .resize(512, 512)
    .toBuffer();

  // Marca de agua centrada abajo (FIJA)
  const svgText = `
  <svg width='512' height='512'>
    <style>
      .watermark {
        font-family: Arial, sans-serif;
        font-weight: bold;
        font-size: 45px;
        fill: white;
        stroke: black;
        stroke-width: 2px;
        opacity: 0.6;
      }
    </style>
    <text x='256' y='492' text-anchor='middle' class='watermark'>${WATERMARK_FIXED}</text>
  </svg>`;
  const composited = await sharp(squareBuffer)
    .composite([{ input: Buffer.from(svgText), top: 0, left: 0 }])
    .webp({ quality: 100 })
    .toBuffer();

  const sticker = new Sticker(composited, {
    pack: packname,
    author: author,
    type: StickerTypes.FULL,
    categories: ["🔥"],
    id: uuidv4(),
    quality: 100
  });
  return await sticker.toBuffer();
}

/**
 * Crea un sticker animado a partir de un buffer de video/GIF.
 * Aplica compresión y redimensionamiento.
 * @param {Buffer} mediaBuffer - Buffer del video o GIF.
 * @param {string} packname - Nombre del pack.
 * @param {string} author - Autor.
 * @returns {Promise<Buffer>} - Buffer del sticker webp animado.
 */
async function createAnimatedSticker(mediaBuffer, packname = 'ConnorBot', author = WATERMARK_FIXED) {
    const tempId = uuidv4();
    const tempInput = path.join(__dirname, '../temp', `input-${tempId}.mp4`);
    const tempOutput = path.join(__dirname, '../temp', `output-${tempId}.webp`);
    const MAX_SIZE_BYTES = 990 * 1024; // 990 KB

    await fs.mkdir(path.dirname(tempInput), { recursive: true });
    await fs.writeFile(tempInput, mediaBuffer);

    try {
        return await new Promise((resolve, reject) => {
            ffmpeg(tempInput)
                .outputOptions([
                    '-vcodec', 'libwebp',
                    '-vf', "scale=512:512:force_original_aspect_ratio=decrease,fps=8,pad=512:512:-1:-1:color=white@0",
                    '-loop', '0',
                    '-ss', '00:00:00.0',
                    '-t', '00:00:07.0', // Limitar a 7 segundos
                    '-preset', 'default',
                    '-an',
                    '-vsync', '0',
                    '-qscale', '80' // Calidad/compresión
                ])
                .toFormat('webp')
                .save(tempOutput)
                .on('end', async () => {
                    try {
                        const stats = await fs.stat(tempOutput);
                        if (stats.size > MAX_SIZE_BYTES) {
                            return reject(new Error(`El sticker es demasiado grande (${(stats.size / 1024).toFixed(0)} KB). Máximo: 990 KB.`));
                        }

                        const processedBuffer = await fs.readFile(tempOutput);
                        
                        const sticker = new Sticker(processedBuffer, {
                            pack: packname,
                            author: author,
                            type: StickerTypes.FULL,
                            categories: ["🎉"],
                            id: uuidv4(),
                            quality: 80
                        });

                        const finalBuffer = await sticker.toBuffer();
                        resolve(finalBuffer);
                    } catch (error) {
                        reject(error);
                    }
                })
                .on('error', (err) => {
                    reject(err);
                });
        });
    } finally {
        // Limpieza garantizada
        try { await fs.unlink(tempInput); } catch (e) { /* Ignorar si no existe */ }
        try { await fs.unlink(tempOutput); } catch (e) { /* Ignorar si no existe */ }
    }
}

module.exports = {
  createStickerFromUrl,
  createStaticSticker,
  createAnimatedSticker,
  WATERMARK_FIXED // Exportar la marca de agua fija para que los comandos puedan usarla
};