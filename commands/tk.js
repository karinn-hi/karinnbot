const sharp = require('sharp');
const { Sticker, StickerTypes } = require('wa-sticker-formatter');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const opentype = require('opentype.js');
const logger = require('../utils/logger');
const ora = require('ora').default;
const fs = require('fs');
const path = require('path');

// --- Carga y cache de fuentes con opentype.js ---
const fontsDir = path.resolve('./fonts');
const fontCache = new Map();

try {
    if (fs.existsSync(fontsDir)) {
        const fontFiles = fs.readdirSync(fontsDir).filter(file => /\.(ttf|otf)$/i.test(file));
        for (const file of fontFiles) {
            try {
                const fontPath = path.join(fontsDir, file);
                const font = opentype.loadSync(fontPath);
                // El nombre de familia en inglés suele ser el más compatible
                const fontFamily = font.names.fontFamily.en;
                if (fontFamily) {
                    fontCache.set(fontFamily.toLowerCase(), { family: fontFamily, path: fontPath });
                    logger.info(`Fuente cargada y cacheada: "${fontFamily}" desde ${file}`);
                } else {
                    logger.warn(`No se pudo encontrar el nombre de familia para la fuente: ${file}`);
                }
            } catch (e) {
                logger.error({ err: e }, `Error al cargar el archivo de fuente ${file}`);
            }
        }
    } else {
        logger.warn(`Directorio de fuentes no encontrado en ${fontsDir}`);
    }
} catch (error) {
    logger.error({ err: error }, 'Error fatal al inicializar el cargador de fuentes');
}
// -------------------------------------------------

// --- Helper para encontrar la fuente en caché ---
const findFont = (query) => {
    const defaultFontFamily = 'Komika Axis'; // Fuente por defecto
    
    if (fontCache.size === 0) return null;
    if (!query) {
        return fontCache.get(defaultFontFamily.toLowerCase()) || fontCache.values().next().value;
    }

    const normalizedQuery = query.toLowerCase().replace(/[-_\s]/g, '');
    let bestMatch = null;
    let highestScore = 0;

    for (const [key, font] of fontCache.entries()) {
        const normalizedFamily = key.replace(/[-_\s]/g, '');
        if (normalizedFamily.includes(normalizedQuery)) {
            const score = normalizedQuery.length / normalizedFamily.length;
            if (score > highestScore) {
                highestScore = score;
                bestMatch = font;
            }
        }
    }

    return bestMatch || fontCache.get(defaultFontFamily.toLowerCase()) || fontCache.values().next().value;
};
// -------------------------------------------------

module.exports = {
    name: '.tk',
    public: true,
    description: 'Crea un sticker aplicando filtros, texto, fuente y color. Uso: .tk <filtros> | <texto> | <fuente> | <color>',
    async run(sock, message, args) {
        const spinner = ora('Creando sticker avanzado...').start();

        try {
            let mediaMessage;
            let commandContent;

            if (message.message.imageMessage?.caption?.trim().toLowerCase().startsWith('.tk')) {
                mediaMessage = message;
                commandContent = message.message.imageMessage.caption.trim().substring('.tk'.length).trim();
            } else if (message.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage &&
                       message.message.extendedTextMessage?.text?.trim().toLowerCase().startsWith('.tk')) {
                mediaMessage = {
                    key: message.message.extendedTextMessage.contextInfo.quotedMessage.key,
                    message: message.message.extendedTextMessage.contextInfo.quotedMessage
                };
                commandContent = message.message.extendedTextMessage.text.trim().substring('.tk'.length).trim();
            } else {
                spinner.stop();
                await sock.sendMessage(message.key.remoteJid, { text: "❌ Comando no válido. Envía una imagen con el comando en el caption, o responde a una imagen con el comando. Uso: .tk <filtros> | <texto> | <fuente> | <color>" }, { quoted: message });
                return;
            }

            const parts = commandContent.split('|');
            const filtros = (parts[0] || '').trim().toLowerCase();
            const texto = (parts[1] || '').trim();
            const fontQuery = (parts[2] || '').trim();
            const textColor = (parts[3] || 'white').trim();

            const font = findFont(fontQuery);
            if (!font) {
                spinner.fail('Error: No hay fuentes cargadas.');
                await sock.sendMessage(message.key.remoteJid, { text: "❌ No se encontraron fuentes en el directorio `fonts`. Asegúrate de que haya archivos .ttf o .otf." }, { quoted: message });
                return;
            }
            
            spinner.text = `Procesando con filtros y la fuente: ${font.family}`;

            const buffer = await downloadMediaMessage(mediaMessage, 'buffer');

            let imgSharp = sharp(buffer);
            const meta = await imgSharp.metadata();
            const size = Math.min(meta.width, meta.height);
            const left = Math.floor((meta.width - size) / 2);
            const top = Math.floor((meta.height - size) / 2);

            let processedSharp = imgSharp
                .extract({ left, top, width: size, height: size })
                .resize(512, 512);

            if (filtros) {
                const { applyFilter } = require('../lib/filterProcessor');
                const filterChain = filtros.split('+').map(f => f.trim());
                for (const instruction of filterChain) {
                    let filterName = instruction;
                    let applyCount = 1;
                    if (instruction.includes('*')) {
                        const [name, countStr] = instruction.split('*');
                        const count = parseInt(countStr, 10);
                        if (name.trim() && !isNaN(count) && count > 0) {
                            filterName = name.trim();
                            applyCount = Math.min(count, 10);
                        }
                    }
                    for (let i = 0; i < applyCount; i++) {
                        processedSharp = await applyFilter(processedSharp, filterName);
                    }
                }
            }

            let finalBuffer;
            const imageBuffer = await processedSharp.toBuffer();

            if (texto) {
                const watermarkFont = findFont('GangBangers') || font;

                const svg = `
                <svg width="512" height="512">
                    <style>
                        .title { fill: ${textColor}; font-size: 60px; font-family: "${font.family}"; text-anchor: middle; paint-order: stroke; stroke: #000000; stroke-width: 5px; }
                        .watermark { fill: rgba(255, 255, 255, 0.62); font-size: 40px; font-family: "${watermarkFont.family}"; text-anchor: start; paint-order: stroke; stroke: rgba(0,0,0,0.5); stroke-width: 1px; font-weight: bold; }
                    </style>
                    <text x="50%" y="85%" class="title">${texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>
                    <text x="20" y="98%" class="watermark">karinn_icee</text>
                </svg>`;

                finalBuffer = await sharp(imageBuffer)
                    .composite([{ input: Buffer.from(svg), tile: false, blend: 'over' }])
                    .webp()
                    .toBuffer();
            } else {
                finalBuffer = await sharp(imageBuffer).webp().toBuffer();
            }

            const sticker = new Sticker(finalBuffer, {
                pack: "BotKittie Stickers",
                author: font.family,
                type: StickerTypes.FULL,
                quality: 100
            });
            await sock.sendMessage(message.key.remoteJid, { sticker: await sticker.toBuffer() }, { quoted: message });

            spinner.succeed(`Sticker creado con la fuente '${font.family}'`);
            await sock.sendMessage(message.key.remoteJid, { delete: message.key });

        } catch (error) {
            spinner.fail('Error en el comando .tk');
            logger.error({ err: error }, 'Error en el comando .tk');
            await sock.sendMessage(message.key.remoteJid, { text: `❌ Ups, algo se rompió. ${error.message}` }, { quoted: message });
        }
    }
};
