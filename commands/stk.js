const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const logger = require('../utils/logger');
const ora = require('ora').default;
const chalk = require('chalk').default;
const { createAnimatedSticker } = require('../lib/sticker');

module.exports = {
    name: '.stk',
    description: 'Convierte un video en un sticker animado.',
    /**
     * Ejecuta el comando .stk para convertir un video en un sticker animado.
     * @param {object} sock - El objeto socket de la conexión de WhatsApp.
     * @param {object} message - El objeto del mensaje recibido.
     * @param {string[]} args - Los argumentos del comando.
     */
    async run(sock, message, args) {
        const { remoteJid } = message.key;
        const botName = sock.user.name || 'BotKittie Dev';
        const spinner = ora({
            text: chalk.yellow('Creando sticker animado...'),
            spinner: 'dots',
            color: 'yellow'
        }).start();

        let mediaMessage = null;

        // Priorizar la detección de media en mensajes citados
        if (message.message?.extendedTextMessage?.contextInfo?.quotedMessage) {
            const quotedMessage = message.message.extendedTextMessage.contextInfo.quotedMessage;
            if (quotedMessage.videoMessage) {
                mediaMessage = {
                    key: message.key, // Usar la key del mensaje actual para la respuesta
                    message: quotedMessage
                };
            }
        } else if (message.message?.videoMessage) {
            // Si el mensaje actual es un video
            mediaMessage = message;
        }

        try {
            if (!mediaMessage) {
                spinner.stop();
                logger.warn('STK: No se pudo detectar mediaMessage. Enviando mensaje de error.');
                const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Envía un video o responde a uno con '.stk'\n│\n╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: message });
                return;
            }

            let buffer;
            try {
                buffer = await downloadMediaMessage(mediaMessage, 'buffer');
                logger.info('STK: Media descargada exitosamente.');
            } catch (err) {
                spinner.stop();
                logger.error('STK: Error al descargar media.', { error: err.message });
                const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No se pudo descargar el video. (${err.message})\n│\n╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: message });
                return;
            }

            if (!buffer) {
                spinner.stop();
                logger.warn('STK: Buffer de media vacío. Enviando mensaje de error.');
                const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No se pudo descargar el video.\n│\n╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: message });
                return;
            }

            let stickerBuffer;
            try {
                stickerBuffer = await createAnimatedSticker(buffer, "ConnorBot", "karinn_icee");
            } catch (stickerErr) {
                spinner.stop();
                const errorMessage = `╭─⬣⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Error creando el sticker animado. (${stickerErr.message})\n│\n╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: message });
                return;
            }

            await sock.sendMessage(remoteJid, { sticker: stickerBuffer }, { quoted: message });
            await sock.sendMessage(remoteJid, { delete: message.key });
            spinner.stop();
            logger.info({ jid: remoteJid }, 'Sticker animado creado exitosamente.');
        } catch (error) {
            spinner.stop();
            logger.error({ err: error }, 'Error en el comando .stk');
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Hubo un error al procesar el video. (${error.message})\n│\n╰─⬣「 *${botName}* 」⬣`;
            await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: message });
        } finally {
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    }
};