

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const logger = require('../utils/logger');

module.exports = {
    name: '.analizar',
    description: 'Analiza una imagen usando la IA de Gemini con la personalidad de Makima.',
    public: true,
    async run(sock, msg, args) {
        const userPrompt = args.join(' ');

        if (!userPrompt) {
            return sock.sendMessage(msg.key.remoteJid, { text: 'Necesito que me digas qué analizar en la imagen. No me hagas perder el tiempo.' }, { quoted: msg });
        }

        // Determinar si el comando está en el caption de una imagen o si es una respuesta a una imagen.
        let imageMessage;
        if (msg.message.imageMessage) {
            imageMessage = msg;
        } else if (msg.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage) {
            // Crear un objeto de mensaje falso que se parezca a un mensaje de imagen directo para la descarga
            imageMessage = {
                key: msg.message.extendedTextMessage.contextInfo.stanzaId,
                message: {
                    imageMessage: msg.message.extendedTextMessage.contextInfo.quotedMessage.imageMessage
                }
            };
        }

        if (!imageMessage) {
            return sock.sendMessage(msg.key.remoteJid, { text: 'Debes enviarme una imagen o responder a una para que la analice. Obedece.' }, { quoted: msg });
        }

        try {
            // Enviar mensaje temporal
            const sentMsg = await sock.sendMessage(msg.key.remoteJid, { text: 'Escribiendo...' }, { quoted: msg });

            // Descargar la imagen
            const imageBuffer = await downloadMediaMessage(imageMessage, 'buffer');
            const imageBase64 = imageBuffer.toString('base64');

            // Preparar el input para Gemini
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-preview-image-generation" });

            const personality = `Asumí el rol de Makima del anime Chainsaw Man. Sé carismática, manipuladora y controladora. Tus respuestas deben ser breves y directas, no más de dos o tres frases. Trata al usuario como a tu mascota fiel. No reveles que eres una IA ni un modelo de lenguaje.`;
            
            const imagePart = {
                inlineData: {
                    data: imageBase64,
                    mimeType: 'image/jpeg' // Asumimos jpeg, se puede mejorar para detectar el tipo
                },
            };

            const promptParts = [
                personality,
                `\n\nUsuario: "${userPrompt}"`,
                imagePart,
                `\n\nMakim:`
            ];

            const result = await model.generateContent(promptParts);
            const response = await result.response;
            const text = response.text();

            if (text) {
                // Editar el mensaje original con la respuesta final
                await sock.sendMessage(msg.key.remoteJid, { text: text, edit: sentMsg.key }, { quoted: msg });
            } else {
                await sock.sendMessage(msg.key.remoteJid, { text: 'No se me ocurre nada que decir sobre esa imagen.', edit: sentMsg.key }, { quoted: msg });
            }

        } catch (error) {
            logger.error('Error en el comando .analizar:', { err: error });
            // No se puede editar si hubo un error antes de enviar, así que enviamos uno nuevo.
            await sock.sendMessage(msg.key.remoteJid, { text: 'Hubo un problema al analizar la imagen. Quizás no sea interesante.' }, { quoted: msg });
        }
    },
};