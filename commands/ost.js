const axios = require('axios');
const ytdl = require('ytdl-core');
const { YouTube } = require('youtube-sr');
const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

const JIKAN_API_URL = 'https://api.jikan.moe/v4';

module.exports = {
    name: '.ost',
    public: true,
    description: 'Busca y descarga el opening o ending de un anime. Uso: .ost <nombre> <op|ed> <número>',
    async run(sock, message, args) {
        const { remoteJid } = message.key;
        const botName = sock.user.name || 'BotKittie Dev';
        let sentLoadingMessage;

        try {
            if (args.length < 3) {
                const usageText = 'Formato incorrecto. Uso: `.ost <nombre del anime> <op|ed> <número>`\n\n*Ejemplo:* `.ost Chainsaw Man op 1`';
                return sock.sendMessage(remoteJid, { text: usageText }, { quoted: message });
            }

            await sock.sendPresenceUpdate('composing', remoteJid);
            await sock.sendMessage(remoteJid, { react: { text: '⏳', key: message.key } });

            const loadingMessage = `╭─⬣「 *Buscando la canción...* 」⬣\n│\n├ ⏳ Esto puede tardar un momento.\n│\n╰─⬣「 *${botName}* 」⬣`;
            sentLoadingMessage = await sock.sendMessage(remoteJid, { text: loadingMessage }, { quoted: message });

            const type = args[args.length - 2].toLowerCase();
            const number = parseInt(args[args.length - 1], 10);
            const animeName = args.slice(0, -2).join(' ');

            if ((type !== 'op' && type !== 'ed') || isNaN(number)) {
                const usageText = 'Formato incorrecto. Debes especificar "op" o "ed" seguido de un número.\n\n*Ejemplo:* `.ost Jujutsu Kaisen ed 2`';
                return sock.sendMessage(remoteJid, { text: usageText, edit: sentLoadingMessage.key });
            }

            // 1. Buscar el anime en Jikan
            const animeSearch = await axios.get(`${JIKAN_API_URL}/anime`, { params: { q: animeName, limit: 1 } });
            if (!animeSearch.data.data.length) {
                return sock.sendMessage(remoteJid, { text: `No se encontró el anime "${animeName}".`, edit: sentLoadingMessage.key });
            }
            const animeId = animeSearch.data.data[0].mal_id;

            // 2. Obtener los temas del anime
            const themesResponse = await axios.get(`${JIKAN_API_URL}/anime/${animeId}/themes`);
            const themes = themesResponse.data.data;
            const targetThemeText = `${type === 'op' ? 'Opening' : 'Ending'} #${number}`;
            
            const song = (type === 'op' ? themes.openings : themes.endings).find(t => t.includes(`"${number}"`) || t.includes(`(${number})`) || t.startsWith(`${number}:`));

            if (!song) {
                return sock.sendMessage(remoteJid, { text: `No se encontró el ${type.toUpperCase()} #${number} para "${animeName}".`, edit: sentLoadingMessage.key });
            }

            // Limpiar el nombre de la canción para la búsqueda
            const songName = song.replace(/by.*$/, '').replace(/"/g, '').replace(/\(.*?\)/, '').trim();
            await sock.sendMessage(remoteJid, { text: `╭─⬣「 *Encontrado* 」⬣\n│\n├ 🎵 Canción: *${songName}*\n├ ⏳ Ahora, descargando el audio...\n│\n╰─⬣「 *${botName}* 」⬣`, edit: sentLoadingMessage.key });

            // 3. Buscar en YouTube
            const video = await YouTube.searchOne(song);
            if (!video) {
                return sock.sendMessage(remoteJid, { text: `No se pudo encontrar la canción "${songName}" en YouTube.`, edit: sentLoadingMessage.key });
            }

            // 4. Descargar y convertir (lógica de .yta)
            const tempDir = path.join(__dirname, '../temp');
            await fs.mkdir(tempDir, { recursive: true });
            const filePath = path.join(tempDir, `${video.id}.mp3`);

            const stream = ytdl(video.url, { quality: 'highestaudio' });
            
            await new Promise((resolve, reject) => {
                ffmpeg(stream)
                    .audioBitrate(128)
                    .save(filePath)
                    .on('end', resolve)
                    .on('error', (err) => {
                        logger.error('FFMPEG Error:', err);
                        reject(err);
                    });
            });

            // 5. Enviar el audio
            await sock.sendMessage(remoteJid, {
                audio: { url: filePath },
                mimetype: 'audio/mp4'
            }, { quoted: message });

            await sock.sendMessage(remoteJid, { text: `╭─⬣「 ✅ *Descarga Completa* ✅ 」⬣\n│\n├ 🎵 *${songName}*\n│\n╰─⬣「 *${botName}* 」⬣`, edit: sentLoadingMessage.key });
            await sock.sendMessage(remoteJid, { react: { text: '✅', key: message.key } });
            await fs.unlink(filePath);

        } catch (error) {
            logger.error('Error en el comando .ost:', { err: error.message, stack: error.stack });
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* ${error.message}\n│\n╰─⬣「 *${botName}* 」⬣`;
            if (sentLoadingMessage) {
                await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
            } else {
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: message });
            }
            await sock.sendMessage(remoteJid, { react: { text: '❌', key: message.key } });
        } finally {
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    }
};