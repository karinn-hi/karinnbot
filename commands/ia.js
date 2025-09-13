const { GoogleGenerativeAI } = require('@google/generative-ai');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

const botStatePath = path.join(__dirname, '..', 'bot_state.json');

// --- Configuración de Gemini ---
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });

// Función para leer el estado del bot de forma segura
async function readBotState() {
    try {
        const data = await fs.readFile(botStatePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') {
            return {}; // Si el archivo no existe, devuelve un estado vacío
        }
        logger.error('Error al leer bot_state.json en ia.js:', error);
        return {};
    }
}

module.exports = {
    name: '.ia',
    description: 'Analiza una imagen usando IA. Responde a una imagen con .ia <pregunta>.',
    public: true,
    async run(sock, msg, args) {
        const userPrompt = args.join(' ');

        if (!userPrompt) {
            return sock.sendMessage(msg.key.remoteJid, { text: 'Debes hacer una pregunta sobre la imagen. Responde a la imagen con `.ia ¿qué es esto?`' }, { quoted: msg });
        }

        const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        if (!quotedMsg) {
            return sock.sendMessage(msg.key.remoteJid, { text: 'Debes responder a una imagen para usar este comando.' }, { quoted: msg });
        }

        const imageMessage = quotedMsg.imageMessage;
        if (!imageMessage) {
            return sock.sendMessage(msg.key.remoteJid, { text: 'El mensaje al que respondiste no es una imagen.' }, { quoted: msg });
        }

        let tempImagePath = '';
        try {
            let waitingMessage = 'Analizando la imagen, un momento... 🧠';
            const currentState = await readBotState();
            if (currentState.ai_character) {
                waitingMessage = `Analizando la imagen como ${currentState.ai_character}...`;
            }
            await sock.sendMessage(msg.key.remoteJid, { text: waitingMessage }, { quoted: msg });

            const imageBuffer = await downloadMediaMessage(
                { key: msg.message.extendedTextMessage.contextInfo.stanzaId, ...quotedMsg },
                'buffer',
                {},
                { logger, reuploadRequest: sock.updateMediaMessage }
            );

            const mimeType = imageMessage.mimetype || 'image/jpeg';
            const imagePart = {
                inlineData: {
                    data: imageBuffer.toString('base64'),
                    mimeType: mimeType,
                },
            };

            let finalUserPrompt = userPrompt;
            if (currentState.ai_character) {
                const character = currentState.ai_character;
                const systemPrompt = `IMPORTANTE: Eres un actor de método. De ahora en adelante, responde TODAS las preguntas como si fueras ${character}. Encarna su personalidad, su forma de hablar, su humor y sus conocimientos. Nunca rompas el personaje. No menciones que eres una IA. Simplemente sé ${character}. Ahora, responde a la siguiente pregunta del usuario sobre la imagen que te enviaron:\n\n`;
                finalUserPrompt = systemPrompt + userPrompt;
            }

            const promptParts = [
                finalUserPrompt,
                imagePart,
            ];

            const result = await model.generateContent({ contents: [{ role: "user", parts: promptParts }] });
            const response = await result.response;
            const text = response.text();

            if (text) {
                await sock.sendMessage(msg.key.remoteJid, { text: text }, { quoted: msg });
            } else {
                await sock.sendMessage(msg.key.remoteJid, { text: 'No pude generar una respuesta a partir de la imagen.' }, { quoted: msg });
            }

        } catch (error) {
            logger.error('Error en el comando .ia:', error);
            await sock.sendMessage(msg.key.remoteJid, { text: 'Ocurrió un error al analizar la imagen. Asegúrate de que la API Key de Gemini sea correcta y tenga permisos para el modelo Vision.' }, { quoted: msg });
        } finally {
            if (tempImagePath) {
                try {
                    await fs.unlink(tempImagePath);
                } catch (cleanupError) {
                    logger.error('Error al limpiar el archivo de imagen temporal:', cleanupError);
                }
            }
        }
    },
};