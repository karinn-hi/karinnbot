const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const logger = require('../utils/logger');
const ora = require('ora').default;
const chalk = require('chalk').default;
const { isOwner } = require('../middlewares/ownerOnly');
const { createStaticSticker, WATERMARK_FIXED } = require('../lib/sticker'); // Importar la nueva función

module.exports = {
    name: '.s',
    description: 'Convierte imagen/sticker a sticker cuadrado 1:1 con marca de agua.',
    /**
     * Ejecuta el comando .s para convertir imagen/sticker a sticker cuadrado 1:1 con marca de agua.
     * @param {object} sock - El objeto socket de la conexión de WhatsApp.
     * @param {object} message - El objeto del mensaje recibido.
     * @param {string[]} args - Los argumentos del comando.
     */
    async run(sock, message, args) {
        const { remoteJid } = message.key;
        const botName = sock.user.name || 'BotKittie Dev';
        const spinner = ora({
            text: chalk.yellow('Creando sticker cuadrado...'),
            spinner: 'dots',
            color: 'yellow'
        }).start();

        // if (!isOwner(message)) {
        //     spinner.stop();
        //     await sock.sendMessage(remoteJid, { text: `❌ Este comando es solo para el propietario del bot.` }, { quoted: message });
        //     return;
        // }

        let mediaMessage = null;

        // Priorizar la detección de media en mensajes citados
        if (message.message?.extendedTextMessage?.contextInfo?.quotedMessage) {
            const quotedMessage = message.message.extendedTextMessage.contextInfo.quotedMessage;
            if (quotedMessage.imageMessage || quotedMessage.stickerMessage) {
                mediaMessage = {
                    key: message.key, // Usar la key del mensaje actual para la respuesta
                    message: quotedMessage
                };
            }
        } else if (message.message?.imageMessage) {
            // Si el mensaje actual es una imagen
            mediaMessage = message;
        }

        try {
            // 1. Enviar indicador de presencia (escribiendo)
            // await sock.sendPresenceUpdate('composing', remoteJid);

            // 2. Reaccionar al mensaje original con un emoji de procesamiento
            // await sock.sendMessage(remoteJid, { react: { text: '⏳', key: message.key } });

            // Enviar mensaje inicial de carga
            // const loadingMessage = `╭─⬣「 *Creando Sticker Cuadrado...* 」⬣\n│\n├ ⏳ Por favor, espera un momento.\n│\n╰─⬣「 *${botName}* 」⬣`;
            // sentLoadingMessage = await sock.sendMessage(remoteJid, { text: loadingMessage }, { quoted: message });

            if (!mediaMessage) {
                spinner.stop();
            logger.warn('S: No se pudo detectar mediaMessage. Enviando mensaje de error.');
                const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Envía una imagen o responde a una con '.s'\n│\n╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: message });
                return;
            }

            let buffer;
            try {
                buffer = await downloadMediaMessage(mediaMessage, 'buffer');
                logger.info('S: Media descargada exitosamente.');
            } catch (err) {
                spinner.stop();
            logger.error('S: Error al descargar media.', { error: err.message });
                const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No se pudo descargar la imagen. (${err.message})\n│\n╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: message });
                return;
            }

            if (!buffer) {
                spinner.stop();
            logger.warn('S: Buffer de media vacío. Enviando mensaje de error.');
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No se pudo descargar la imagen.\n│\n╰─⬣「 *${botName}* 」⬣`;
            await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: message });
            return;
            }

            let stickerBuffer;
            try {
                stickerBuffer = await createStaticSticker(buffer, "ConnorBot", WATERMARK_FIXED);
            } catch (stickerErr) {
                spinner.stop();
                const errorMessage = `╭─⬣⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Error creando el sticker. (${stickerErr.message})\n│\n╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: message });
                return;
            }

            await sock.sendMessage(remoteJid, { sticker: stickerBuffer }, { quoted: message });
            // Eliminar el mensaje del comando original
            await sock.sendMessage(remoteJid, { delete: message.key });
            spinner.stop();
            logger.info({ jid: remoteJid }, 'Sticker cuadrado creado exitosamente.');
        } catch (error) {
            spinner.stop();
            logger.error({ err: error }, 'Error en el comando .s');
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Hubo un error al procesar la imagen. (${error.message})\n│\n╰─⬣「 *${botName}* 」⬣`;
            await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: message });
        } finally {
            // Siempre restaurar la presencia a disponible
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    }
};