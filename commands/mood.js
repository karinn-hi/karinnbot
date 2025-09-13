const axios = require('axios');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');
const { createStaticSticker } = require('../lib/sticker'); // Importamos la función clave

// --- Mapa de Moods y Categorías de la API ---
const moodMap = {
    feliz: ['happy', 'smile', 'dance', 'highfive'],
    triste: ['cry', 'cringe'],
    amor: ['love', 'hug', 'kiss', 'pat', 'cuddle', 'blush'],
    enfado: ['angry', 'slap', 'bonk', 'kick', 'kill'],
    celebrar: ['dance', 'happy', 'waifu'],
    saludar: ['wave', 'hello'],
    confundido: ['confused']
};

const WAIFU_PICS_API_BASE = 'https://api.waifu.pics/sfw/';

module.exports = {
    name: '.mood',
    public: true,
    description: 'Crea un sticker aleatorio basado en tu estado de ánimo. Uso: .mood <estado>',
    async run(sock, message, args) {
        const botName = BOT_NAME || 'Bot';
        const mood = args[0]?.toLowerCase();

        // Subcomando para listar los moods disponibles
        if (mood === 'lista') {
            const availableMoods = Object.keys(moodMap).join(', ');
            let responseText = `╭─⬣「 ✨ Estados de Ánimo Disponibles ✨ 」⬣\n`;
            responseText += `│\n`;
            responseText += `├ ${availableMoods}\n`;
            responseText += `│\n`;
            responseText += `╰─⬣「 *Usa .mood <estado>* 」⬣`;
            return sock.sendMessage(message.key.remoteJid, { text: responseText }, { quoted: message });
        }

        if (!mood || !moodMap[mood]) {
            return sock.sendMessage(message.key.remoteJid, { text: 'Por favor, elige un estado de ánimo válido. Usa `.mood lista` para ver las opciones.' }, { quoted: message });
        }

        try {
            // 1. Seleccionar una categoría aleatoria del mood elegido
            const categories = moodMap[mood];
            const randomCategory = categories[Math.floor(Math.random() * categories.length)];

            // 2. Obtener la URL de la imagen de la API
            const apiResponse = await axios.get(WAIFU_PICS_API_BASE + randomCategory);
            const imageUrl = apiResponse.data.url;

            if (!imageUrl) {
                throw new Error('La API no devolvió una URL de imagen.');
            }

            // 3. Descargar la imagen a un buffer
            const imageBufferResponse = await axios.get(imageUrl, { responseType: 'arraybuffer' });
            const imageBuffer = Buffer.from(imageBufferResponse.data, 'binary');

            // 4. Usar la función existente para crear el sticker con marca de agua
            const stickerBuffer = await createStaticSticker(imageBuffer, botName, 'karinn_icee');

            // 5. Enviar el sticker
            await sock.sendMessage(message.key.remoteJid, { sticker: stickerBuffer }, { quoted: message });

        } catch (error) {
            logger.error('Error en el comando .mood:', { err: error.message });
            await sock.sendMessage(message.key.remoteJid, { text: 'Ocurrió un error al crear tu sticker de mood. La API podría no estar disponible.' }, { quoted: message });
        }
    }
};