const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');
const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

module.exports = {
    name: '.towebm',
    public: true,
    description: 'Convierte un video a formato WebM. Responde a un video con .towebm',
    async run(sock, message, args) {
        const botName = BOT_NAME || 'Bot';
        let mediaMessage;

        // Identificar el mensaje con el video (ya sea el mensaje actual o el citado)
        if (message.message.videoMessage) {
            mediaMessage = message;
        } else if (message.message.extendedTextMessage?.contextInfo?.quotedMessage?.videoMessage) {
            mediaMessage = {
                key: message.message.extendedTextMessage.contextInfo.quotedMessage.key,
                message: message.message.extendedTextMessage.contextInfo.quotedMessage
            };
        }

        if (!mediaMessage) {
            await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Responde a un video con el comando .towebm para convertirlo a WebM.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
            return;
        }

        // Reaccionar al mensaje para indicar que se está procesando
        await sock.sendMessage(message.key.remoteJid, { react: { text: '🔄', key: message.key } });

        const inputFilePath = path.join(__dirname, '..', 'temp', `${uuidv4()}.mp4`);
        const outputFilePath = path.join(__dirname, '..', 'temp', `${uuidv4()}.webm`);

        try {
            const buffer = await downloadMediaMessage(mediaMessage, 'buffer');
            await fs.writeFile(inputFilePath, buffer);

            await new Promise((resolve, reject) => {
                ffmpeg(inputFilePath)
                    .outputOptions([
                        '-c:v libvpx', // Codec para WebM
                        '-crf 10', // Factor de calidad (0-63, menor es mejor calidad y mayor tamaño)
                        '-b:v 1M', // Bitrate de video (ajustar según necesidad)
                        '-c:a libopus', // Codec de audio para WebM
                        '-b:a 128k', // Bitrate de audio
                        '-vf scale=-1:720' // Escalar a 720p de alto, manteniendo el aspecto
                    ])
                    .format('webm')
                    .on('end', () => {
                        resolve();
                    })
                    .on('error', (err) => {
                        reject(err);
                    })
                    .save(outputFilePath);
            });

            const webmBuffer = await fs.readFile(outputFilePath);

            // Enviar el archivo WebM
            await sock.sendMessage(message.key.remoteJid, { document: webmBuffer, mimetype: 'video/webm', fileName: 'video.webm' }, { quoted: message });
            await sock.sendMessage(message.key.remoteJid, { react: { text: '✅', key: message.key } });

        } catch (error) {
            logger.error(`Error en el comando .towebm: ${error.stack}`);
            await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Hubo un error al convertir el video a WebM. (${error.message})\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
            await sock.sendMessage(message.key.remoteJid, { react: { text: '❌', key: message.key } });
        } finally {
            // Limpiar archivos temporales
            await fs.unlink(inputFilePath).catch(e => logger.error(`Error al eliminar ${inputFilePath}: ${e.message}`));
            await fs.unlink(outputFilePath).catch(e => logger.error(`Error al eliminar ${outputFilePath}: ${e.message}`));
        }
    }
};