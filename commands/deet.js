const sharp = require('sharp');
const { Sticker, StickerTypes } = require('wa-sticker-formatter');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const logger = require('../utils/logger');
const ora = require('ora').default;
const boxen = require('boxen').default;
const chalk = require('chalk');
const { BOT_NAME } = require('../config/config');
const { WATERMARK_FIXED } = require('../lib/sticker');
const { applyFilter, renderSvgToBuffer } = require('../lib/filterProcessor');

module.exports = {
    name: '.z',
    description: 'Convierte una imagen en un sticker con texto personalizado. Uso: .deet <filtro> | <texto> | [color]. El color es opcional y puede ser un nombre (red, blue), un código hexadecimal (#FF0000) o RGB (rgb(255,0,0)).',
    /**
     * Ejecuta el comando .deet para convertir una imagen en un sticker con texto personalizado y filtros.
     * @param {object} sock - El objeto socket de la conexión de WhatsApp.
     * @param {object} message - El objeto del mensaje recibido.
     * @param {string[]} args - Los argumentos del comando.
     */
    async run(sock, message, args) {
        const botName = BOT_NAME;
        const spinner = ora({
            text: chalk.yellow('Creando sticker con texto...'),
            spinner: 'dots',
            color: 'yellow'
        }).start();
        try {
            let mediaMessage;
            let filtro = '';
            let texto = '';
            let colorTexto = 'orange';

            // Detectar si el comando viene en el caption de una imagen
            const caption = message.message.imageMessage?.caption || '';
            const isDeetInCaption = caption.trim().toLowerCase().includes('.deet');

            if (isDeetInCaption) {
                mediaMessage = message;
                // Extraer la parte del caption después de ".deet"
                const commandContent = caption.trim().substring(caption.trim().toLowerCase().indexOf('.deet') + '.deet'.length).trim();
                const parts = commandContent.split('|');
                filtro = (parts[0] || '').trim().toLowerCase();
                texto = (parts[1] || '').trim();
                colorTexto = (parts[2] || 'orange').trim();

            } else if (message.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage) {
                // El comando está en la respuesta a una imagen
                mediaMessage = {
                    key: message.message.extendedTextMessage.contextInfo.quotedMessage.key,
                    message: message.message.extendedTextMessage.contextInfo.quotedMessage
                };
                // Aquí, el texto del comando está en el mensaje de respuesta
                const fullArgs = (message.message.extendedTextMessage.text || '').trim().split(' ').slice(1).join(' ');
                const parts = fullArgs.split('|');
                filtro = (parts[0] || '').trim().toLowerCase();
                texto = (parts[1] || '').trim();
                colorTexto = (parts[2] || 'orange').trim();

            } else if (message.message.imageMessage) {
                mediaMessage = message;
                // Si es solo una imagen sin .deet en el caption o respuesta, no hay argumentos de texto
                filtro = '';
                texto = '';
                colorTexto = 'orange';
            }

            if (!mediaMessage) {
                spinner.stop();
                await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Envía una imagen o responde a una con '.deet <filtro> | <texto> | [color]'.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
                return;
            }

            let buffer;
            try {
                buffer = await downloadMediaMessage(mediaMessage, 'buffer');
            } catch (err) {
                spinner.stop();
                await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No se pudo descargar la imagen. (${err.message})\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
                return;
            }

            if (!buffer) {
                spinner.stop();
                await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No se pudo descargar la imagen.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
                return;
            }

            let imgSharp = sharp(buffer);
            const meta = await imgSharp.metadata();
            const size = Math.min(meta.width, meta.height);
            const left = Math.floor((meta.width - size) / 2);
            const top = Math.floor((meta.height - size) / 2);

            // Primero, estandarizar la imagen a 512x512
            let processedSharp = imgSharp
                .extract({ left, top, width: size, height: size })
                .resize(512, 512);

            // Luego, aplicar los filtros sobre la imagen ya estandarizada
            const filterChain = filtro.split('+').map(f => f.trim());
            for (const instruction of filterChain) {
                const match = instruction.match(/^([a-zA-Z0-9_-]+)(?:\(([^)]+)\))?$/);
                if (!match) continue;

                const [, filterName, paramValue] = match;
                const params = { value: paramValue };

                processedSharp = await applyFilter(processedSharp, filterName, params);
            }
            
            const squareBuffer = await processedSharp.toBuffer();

            // Añadir texto personalizado y marca de agua
            
            const svgOverlayString = `
            <svg width='512' height='512' xmlns='http://www.w3.org/2000/svg'>
              <style>
                .custom-text {
                  font-family: 'gangbangers', 'Arial Black', sans-serif;
                  font-weight: 900;
                  font-size: 45px;
                  fill: ${colorTexto};
                  stroke: black;
                  stroke-width: 2px;
                  text-anchor: middle;
                }
                .watermark {
                  font-family: Arial, sans-serif;
                  font-weight: bold;
                  font-size: 35px;
                  fill: rgba(255, 255, 255, 1);
                  stroke: rgba(53, 51, 51, 1);
                  stroke-width: 1px;
                  opacity: 100;
                  text-anchor: middle;
                }
              </style>
              <text x='256' y='450' class='custom-text'>${texto.toUpperCase()}</text>
              <text x='493' y='40' class='watermark'>${WATERMARK_FIXED}</text>
            </svg>`;

            const svgOverlayBuffer = await renderSvgToBuffer(svgOverlayString, 512, 512);

            const composited = await sharp(squareBuffer)
                .resize(512, 512) // Asegurar las dimensiones antes de componer
                .composite([{ input: svgOverlayBuffer, top: 0, left: 0 }])
                .webp({ quality: 100 })
                .toBuffer();

            const sticker = new Sticker(composited, {
                pack: BOT_NAME,
                author: WATERMARK_FIXED,
                type: StickerTypes.FULL,
                categories: ["😈", "🔥"],
                id: "kittie-bot",
                quality: 100
            });

            await sock.sendMessage(message.key.remoteJid, { sticker: await sticker.toBuffer() }, { quoted: message });
            // Eliminar el mensaje del comando original
            await sock.sendMessage(message.key.remoteJid, { delete: message.key });
            spinner.stop();
            const boxedMessage = boxen('Sticker con texto creado exitosamente!', {
                padding: 1,
                margin: 1,
                borderStyle: 'round',
                borderColor: 'white',
                backgroundColor: '#ffffff'
            });
            logger.info({ jid: message.key.remoteJid }, 'Sticker con texto creado exitosamente.');

        } catch (error) {
            spinner.stop();
            logger.error(`Error en el comando .deet: ${error.stack}`);
            await sock.sendMessage(message.key.remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Hubo un error al procesar la imagen o el texto. (${error.message})\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
        }
    }
};