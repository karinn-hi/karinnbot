const axios = require('axios');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');
const { createStaticSticker } = require('../lib/sticker');

// --- Lista de categorías NSFW disponibles en la API ---
const nsfwCategories = [
    'waifu',
    'neko',
    'trap',
    'blowjob'
    // Se pueden añadir más categorías de la API de waifu.pics/docs si se desea
];

const WAIFU_PICS_API_BASE = 'https://api.waifu.pics/nsfw/';

module.exports = {
    name: '.nsf',
    public: false, // ¡IMPORTANTE! Restringido al dueño del bot
    description: 'Crea un sticker NSFW aleatorio. Uso: .nsfwmood <categoría>',
    async run(sock, message, args) {
        const botName = BOT_NAME || 'Bot';
        const category = args[0]?.toLowerCase();

        // Subcomando para listar las categorías disponibles
        if (category === 'lista') {
            const availableCategories = nsfwCategories.join(', ');
            let responseText = `╭─⬣「 🔞 Categorías NSFW Disponibles 🔞 」⬣\n`;
            responseText += `│\n`;
            responseText += `├ ${availableCategories}\n`;
            responseText += `│\n`;
            responseText += `╰─⬣「 *Usa .nsfwmood <categoría>* 」⬣`;
            return sock.sendMessage(message.key.remoteJid, { text: responseText }, { quoted: message });
        }

        if (!category || !nsfwCategories.includes(category)) {
            return sock.sendMessage(message.key.remoteJid, { text: 'Por favor, elige una categoría NSFW válida. Usa `.nsfwmood lista` para ver las opciones.' }, { quoted: message });
        }

        try {
            // 1. Obtener la URL de la imagen de la API
            const apiResponse = await axios.get(WAIFU_PICS_API_BASE + category);
            const imageUrl = apiResponse.data.url;

            if (!imageUrl) {
                throw new Error('La API no devolvió una URL de imagen.');
            }

            // 2. Descargar la imagen a un buffer
            const imageBufferResponse = await axios.get(imageUrl, { responseType: 'arraybuffer' });
            const imageBuffer = Buffer.from(imageBufferResponse.data, 'binary');

            // 3. Usar la función existente para crear el sticker con marca de agua
            const stickerBuffer = await createStaticSticker(imageBuffer, botName, 'karinn_icee');

            // 4. Enviar el sticker
            await sock.sendMessage(message.key.remoteJid, { sticker: stickerBuffer }, { quoted: message });

        } catch (error) {
            logger.error('Error en el comando .nsfwmood:', { err: error.message });
            await sock.sendMessage(message.key.remoteJid, { text: 'Ocurrió un error al crear tu sticker NSFW. La API podría no estar disponible.' }, { quoted: message });
        }
    }
};