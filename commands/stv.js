const { Sticker, StickerTypes } = require('wa-sticker-formatter');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');
const { WATERMARK_FIXED } = require('../lib/sticker'); // Importar WATERMARK_FIXED desde lib/sticker
const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

module.exports = {
    name: '.stv',
    public: true,
    description: 'Convierte videos o GIFs en stickers animados. Responde a un video con .stv',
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
            await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* Responde a un video o GIF con el comando .stv para convertirlo en sticker.
│
╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
            return;
        }

        // Reaccionar al mensaje para indicar que se está procesando
        await sock.sendMessage(message.key.remoteJid, { react: { text: '📹', key: message.key } });

        const inputFilePath = path.join(__dirname, '..', 'temp', `${uuidv4()}.mp4`);
        const outputFilePath = path.join(__dirname, '..', 'temp', `${uuidv4()}.webp`);

        try {
            const buffer = await downloadMediaMessage(mediaMessage, 'buffer');

            // Verificar la duración del video (máximo 10 segundos para stickers)
            const videoDuration = mediaMessage.message.videoMessage.seconds;
            if (videoDuration > 5) { // Límite de 5 segundos
                 await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Video Largo ❌ 」⬣
│
├ 💬 *Mensaje:* El video es demasiado largo (${videoDuration}s). El máximo permitido para stickers es 5 segundos.
│
╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
                 await sock.sendMessage(message.key.remoteJid, { react: { text: '❌', key: message.key } });
                return;
            }

            await fs.writeFile(inputFilePath, buffer);

            await new Promise((resolve, reject) => {
                ffmpeg(inputFilePath)
                    .outputOptions([
                        '-vcodec libwebp',
                        '-an', // Eliminar audio
                        '-q:v 75', // Calidad de video WebP (0-100, más alto = más compresión)
                        `-vf scale=512:512,drawtext=text='${WATERMARK_FIXED}':x=W-tw-10:y=H-th-10:fontcolor=white:fontsize=24:box=1:boxcolor=black@0.5`
                    ])
                    .duration(5) // Recortar a 5 segundos
                    .format('webp')
                    .on('end', () => {
                        resolve();
                    })
                    .on('error', (err) => {
                        reject(err);
                    })
                    .save(outputFilePath);
            });

            const watermarkedBuffer = await fs.readFile(outputFilePath);

            // Verificar el tamaño del sticker (límite de 990 KB)
            if (watermarkedBuffer.length > 990 * 1024) {
                await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Sticker muy pesado ❌ 」⬣
│
├ 💬 *Mensaje:* El sticker resultante (${(watermarkedBuffer.length / 1024).toFixed(0)} KB) supera el límite de 990 KB.
├ 💡 *Sugerencia:* Intenta con un video más corto o con menos detalles.
│
╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
                await sock.sendMessage(message.key.remoteJid, { react: { text: '❌', key: message.key } });
                return;
            }

            const sticker = new Sticker(watermarkedBuffer, {
                pack: botName,
                author: WATERMARK_FIXED,
                type: StickerTypes.FULL,
                quality: 40,
            });

            const finalStickerBuffer = await sticker.toBuffer();

            // Verificar el tamaño del sticker final (límite de 990 KB)
            if (finalStickerBuffer.length > 990 * 1024) {
                await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Sticker muy pesado ❌ 」⬣\n│\n├ 💬 *Mensaje:* El sticker resultante (${(finalStickerBuffer.length / 1024).toFixed(0)} KB) supera el límite de 990 KB.\n├ 💡 *Sugerencia:* Intenta con un video más corto o con menos detalles.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
                await sock.sendMessage(message.key.remoteJid, { react: { text: '❌', key: message.key } });
                return;
            }

            await sock.sendMessage(message.key.remoteJid, { sticker: finalStickerBuffer }, { quoted: message });
            await sock.sendMessage(message.key.remoteJid, { react: { text: '✅', key: message.key } });

        } catch (error) {
            logger.error(`Error en el comando .stv: ${error.stack}`);
            await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* Hubo un error al crear el sticker animado. Asegúrate de que sea un video o GIF válido.
│
╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
            await sock.sendMessage(message.key.remoteJid, { react: { text: '❌', key: message.key } });
        } finally {
            // Limpiar archivos temporales
            await fs.unlink(inputFilePath).catch(e => logger.error(`Error al eliminar ${inputFilePath}: ${e.message}`));
            await fs.unlink(outputFilePath).catch(e => logger.error(`Error al eliminar ${outputFilePath}: ${e.message}`));
        }
    }
};