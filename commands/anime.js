const axios = require('axios');
const logger = require('../utils/logger');
const { generateContent } = require('../utils/geminiHelper');
const { BOT_NAME } = require('../config/config');

const JIKAN_API_URL = 'https://api.jikan.moe/v4';

function truncateText(text, maxLength) {
    if (!text) return 'No disponible.';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength).trim() + '...';
}

async function getTranslatedInfo(originalText, type) {
    const prompt = `
        Traduce al español la siguiente ficha de información para un bot de WhatsApp.
        - Mantén el formato, los emojis y los títulos.
        - Sé natural y conciso.
        - No agregues información que no esté presente.
        - Tu respuesta debe ser solo la ficha traducida, sin introducciones.
        ---
        ${originalText}
        ---
    `;
    return await generateContent(prompt);
}

module.exports = {
    name: '.anime',
    public: true,
    description: 'Busca información sobre un anime o personaje. Uso: .anime <nombre> o .anime -c <personaje>',
    async run(sock, message, args) {
        if (args.length === 0) {
            return sock.sendMessage(message.key.remoteJid, { text: 'Debes proporcionar un nombre para buscar.\n\n*Ejemplos:*\n.anime Attack on Titan\n.anime -c Levi' }, { quoted: message });
        }

        const isCharacterSearch = args[0].toLowerCase() === '-c';
        const query = isCharacterSearch ? args.slice(1).join(' ') : args.join(' ');

        if (!query) {
            return sock.sendMessage(message.key.remoteJid, { text: 'Por favor, especifica qué quieres buscar.' }, { quoted: message });
        }

        try {
            let originalInfo = '';
            let imageUrl = '';
            let searchType = '';

            if (isCharacterSearch) {
                const response = await axios.get(`${JIKAN_API_URL}/characters`, { params: { q: query, limit: 1, order_by: 'favorites', sort: 'desc' } });
                const character = response.data.data[0];
                if (!character) return sock.sendMessage(message.key.remoteJid, { text: `❌ No se encontró ningún personaje llamado "${query}".` }, { quoted: message });

                searchType = 'personaje';
                imageUrl = character.images.jpg.image_url;
                const animeOfCharacter = (character.anime && character.anime.length > 0) ? character.anime[0].anime.title : 'No especificado';
                originalInfo = `╭─⬣「 👤 Ficha de Personaje 👤 」⬣\n│\n├ 👤 *Nombre:* ${character.name}\n`;
                if (character.name_kanji) originalInfo += `├ 🇯🇵 *Kanji:* ${character.name_kanji}\n`;
                originalInfo += `├ 📺 *Anime Principal:* ${animeOfCharacter}\n│\n├ ℹ️ *Descripción:*\n│ ${truncateText(character.about, 400)}\n│\n╰─⬣「 *Fuente: MyAnimeList* 」⬣`;

            } else {
                const response = await axios.get(`${JIKAN_API_URL}/anime`, { params: { q: query, limit: 1 } });
                const anime = response.data.data[0];
                if (!anime) return sock.sendMessage(message.key.remoteJid, { text: `❌ No se encontró ningún anime llamado "${query}".` }, { quoted: message });

                searchType = 'anime';
                imageUrl = anime.images.jpg.large_image_url;
                originalInfo = `╭─⬣「 📺 Ficha de Anime 📺 」⬣\n│\n├ 🇯🇵 *Título Original:* ${anime.title}\n`;
                if (anime.title_english) originalInfo += `├ 🇺🇸 *Título en Inglés:* ${anime.title_english}\n`;
                originalInfo += `├ ⭐️ *Puntuación:* ${anime.score ? `${anime.score} / 10` : 'N/A'}\n`;
                originalInfo += `├ 🎬 *Episodios:* ${anime.episodes || 'N/A'}\n`;
                originalInfo += `├ 🗓️ *Estado:* ${anime.status || 'N/A'}\n│\n├ 📖 *Sinopsis:*\n│ ${truncateText(anime.synopsis, 500)}\n│\n╰─⬣「 *Fuente: MyAnimeList* 」⬣`;
            }

            // 1. Enviar el mensaje original en inglés
            const sentMessage = await sock.sendMessage(message.key.remoteJid, {
                image: { url: imageUrl },
                caption: originalInfo + '\n\n*Traduciendo al español... ⏳*'
            }, { quoted: message });

            // 2. Obtener la traducción
            const translatedInfo = await getTranslatedInfo(originalInfo, searchType);

            // 3. Editar el mensaje si la traducción fue exitosa
            if (translatedInfo) {
                await sock.sendMessage(message.key.remoteJid, {
                    image: { url: imageUrl },
                    caption: translatedInfo,
                    edit: sentMessage.key
                });
            } else {
                // Si la traducción falla, simplemente editamos para quitar el mensaje de "Traduciendo..."
                await sock.sendMessage(message.key.remoteJid, {
                    image: { url: imageUrl },
                    caption: originalInfo,
                    edit: sentMessage.key
                });
                logger.warn('Falló la traducción de la ficha. Se dejó la original.');
            }

        } catch (error) {
            logger.error('Error en el comando .anime:', error);
            await sock.sendMessage(message.key.remoteJid, { text: 'Ocurrió un error al buscar la información. La API podría no estar disponible.' }, { quoted: message });
        }
    }
};