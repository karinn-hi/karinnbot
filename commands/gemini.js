const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

const botStatePath = path.join(__dirname, '..', 'bot_state.json');

// Función para leer el estado del bot de forma segura
async function readBotState() {
    try {
        const data = await fs.readFile(botStatePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') {
            return {}; // Si el archivo no existe, devuelve un estado vacío
        }
        logger.error('Error al leer bot_state.json en gemini.js:', error);
        return {};
    }
}

module.exports = {
    name: '.karin',
    description: 'Interactúa con el modelo Gemini de Google AI.',
    public: true,
    async run(sock, msg, args) {
        const { remoteJid } = msg.key;
        const userPrompt = args.join(' ');

        if (!userPrompt) {
            return sock.sendMessage(remoteJid, { text: 'Debes darme una orden.' }, { quoted: msg });
        }

        let sentMessage;
        try {
            await sock.sendPresenceUpdate('composing', remoteJid);

            let finalPrompt = userPrompt;
            let waitingMessage = 'Pensando...';

            const currentState = await readBotState();
            if (currentState.ai_character) {
                const character = currentState.ai_character;
                const systemPrompt = `IMPORTANTE: Eres un actor de método. De ahora en adelante, responde TODAS las preguntas como si fueras ${character}. Encarna su personalidad, su forma de hablar, su humor y sus conocimientos. Sé conversacional y directo, como un humano, evitando respuestas largas o genéricas. Nunca rompas el personaje. No menciones que eres una IA. Simplemente sé ${character}. Ahora, responde a la siguiente pregunta del usuario:

`;
                finalPrompt = systemPrompt + userPrompt;
                waitingMessage = `... ${character}...`;
            }
            
            sentMessage = await sock.sendMessage(remoteJid, { text: waitingMessage }, { quoted: msg });

            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

            const result = await model.generateContent(finalPrompt);
            const response = await result.response;
            const text = response.text();

            if (text) {
                await sock.sendMessage(remoteJid, { text: text, edit: sentMessage.key });
            } else {
                await sock.sendMessage(remoteJid, { text: 'No pude generar una respuesta. Intenta de nuevo.', edit: sentMessage.key });
            }

        } catch (error) {
            logger.error('Error con la API de Gemini:', error);
            const errorMessage = 'Hubo un problema al comunicarme con Gemini. Asegurate de que la API Key sea correcta y tengas créditos.';
            if (sentMessage) {
                await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentMessage.key });
            } else {
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: msg });
            }
        } finally {
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    },
};