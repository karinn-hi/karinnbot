const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');
const { WATERMARK_FIXED } = require('../lib/sticker');
const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

module.exports = {
    name: '.togif',
    public: true,
    description: 'Convierte videos o GIFs en stickers GIF animados. Responde a un video/GIF con .togif',
    async run(sock, message, args) {
        const botName = BOT_NAME || 'Bot';
        let mediaMessage;

        // Identificar el mensaje con el video/GIF (ya sea el mensaje actual o el citado)
        if (message.message.videoMessage || message.message.imageMessage) {
            mediaMessage = message;
        } else if (message.message.extendedTextMessage?.contextInfo?.quotedMessage?.videoMessage || message.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage) {
            mediaMessage = {
                key: message.message.extendedTextMessage.contextInfo.quotedMessage.key,
                message: message.message.extendedTextMessage.contextInfo.quotedMessage
            };
        }

        if (!mediaMessage) {
            await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Responde a un video o GIF con el comando .togif para convertirlo en sticker GIF.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
            return;
        }

        // Reaccionar al mensaje para indicar que se está procesando
        await sock.sendMessage(message.key.remoteJid, { react: { text: '🔄', key: message.key } });

        const inputFilePath = path.join(__dirname, '..', 'temp', `${uuidv4()}.${mediaMessage.message.videoMessage ? 'mp4' : 'gif'}`);
        const outputFilePath = path.join(__dirname, '..', 'temp', `${uuidv4()}.gif`);

        try {
            const buffer = await downloadMediaMessage(mediaMessage, 'buffer');

            // Verificar la duración del video (máximo 5 segundos)
            if (mediaMessage.message.videoMessage && mediaMessage.message.videoMessage.seconds > 5) {
                 await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Video Largo ❌ 」⬣\n│\n├ 💬 *Mensaje:* El video es demasiado largo (${mediaMessage.message.videoMessage.seconds}s). El máximo permitido para stickers GIF es 5 segundos.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
                 await sock.sendMessage(message.key.remoteJid, { react: { text: '❌', key: message.key } });
                return;
            }

            await fs.writeFile(inputFilePath, buffer);

            await new Promise((resolve, reject) => {
                ffmpeg(inputFilePath)
                    .outputOptions([
                        '-vf', `fps=10,scale=512:512:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1]paletteuse,drawtext=text='${WATERMARK_FIXED}':x=W-tw-10:y=H-th-10:fontcolor=white:fontsize=24:box=1:boxcolor=black@0.5`,
                        '-loop', '0', // Bucle infinito
                        '-t', '5' // Recortar a 5 segundos
                    ])
                    .format('gif')
                    .on('end', () => {
                        resolve();
                    })
                    .on('error', (err) => {
                        reject(err);
                    })
                    .save(outputFilePath);
            });

            const gifBuffer = await fs.readFile(outputFilePath);

            // Verificar el tamaño del GIF (límite de 2 MB para GIFs)
            if (gifBuffer.length > 2 * 1024 * 1024) { // 2 MB
                await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ GIF muy pesado ❌ 」⬣\n│\n├ 💬 *Mensaje:* El sticker GIF resultante (${(gifBuffer.length / (1024 * 1024)).toFixed(2)} MB) supera el límite de 2 MB.\n├ 💡 *Sugerencia:* Intenta con un video/GIF más corto o con menos movimiento.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
                await sock.sendMessage(message.key.remoteJid, { react: { text: '❌', key: message.key } });
                return;
            }

            // Enviar el GIF como un documento o imagen animada
            await sock.sendMessage(message.key.remoteJid, { video: gifBuffer, gifPlayback: true, mimetype: 'image/gif' }, { quoted: message });
            await sock.sendMessage(message.key.remoteJid, { react: { text: '✅', key: message.key } });

        } catch (error) {
            logger.error(`Error en el comando .togif: ${error.stack}`);
            await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Hubo un error al crear el sticker GIF. Asegúrate de que sea un video o GIF válido.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
            await sock.sendMessage(message.key.remoteJid, { react: { text: '❌', key: message.key } });
        } finally {
            // Limpiar archivos temporales
            await fs.unlink(inputFilePath).catch(e => logger.error(`Error al eliminar ${inputFilePath}: ${e.message}`));
            await fs.unlink(outputFilePath).catch(e => logger.error(`Error al eliminar ${outputFilePath}: ${e.message}`));
        }
    }
};