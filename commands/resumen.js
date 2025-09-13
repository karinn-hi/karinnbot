const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs').promises;
const path = require('path');
const { isOwner } = require('../middlewares/ownerOnly');
const logger = require('../utils/logger');

const botStatePath = path.join(__dirname, '..', 'bot_state.json');

// Función para leer el estado del bot de forma segura
async function readBotState() {
    try {
        const data = await fs.readFile(botStatePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') return {};
        logger.error('Error al leer bot_state.json en resumen.js:', error);
        return {};
    }
}

module.exports = {
    name: '.resumen',
    description: 'La IA resume los últimos 100 mensajes del chat. Solo para admins.',
    async run(sock, msg, args, chatHistory) {
        const { remoteJid, participant } = msg.key;

        // 1. Verificar permisos (solo grupos y admins)
        if (!remoteJid.endsWith('@g.us')) {
            return sock.sendMessage(remoteJid, { text: 'Este comando solo funciona en grupos.' }, { quoted: msg });
        }

        const isUserOwner = isOwner(msg);
        const groupMetadata = await sock.groupMetadata(remoteJid);
        const admins = groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id);
        const isAdmin = admins.includes(participant);

        if (!isAdmin && !isUserOwner) {
            return sock.sendMessage(remoteJid, { text: 'Este comando es solo para administradores.' }, { quoted: msg });
        }

        let sentMessage;
        try {
            await sock.sendPresenceUpdate('composing', remoteJid);

            // 2. Obtener historial y verificar que exista
            const history = chatHistory[remoteJid];
            if (!history || history.length < 20) { // Pedir un mínimo de 20 mensajes para un buen resumen
                return sock.sendMessage(remoteJid, { text: 'Necesito escuchar un poco más la conversación para poder hacer un buen resumen. Aún no hay suficientes mensajes.' }, { quoted: msg });
            }

            const formattedHistory = history.join('\n');
            const currentState = await readBotState();
            const character = currentState.ai_character || 'una IA neutral y eficiente';

            // 3. Construir el prompt para la IA
            const systemPrompt = `IMPORTANTE: Eres un experto en analizar y resumir conversaciones de chat. A continuación, te proporcionaré un registro de un chat de grupo. Tu tarea es responder con un resumen que incluya:
1. Los 2 o 3 temas principales de los que se habló.
2. Quiénes fueron los 2 o 3 usuarios más activos o importantes en la conversación.
3. Cuál es el "mood" o ambiente general de la conversación (ej: divertido, tenso, colaborativo).

REGLA DE ORO: Debes presentar este resumen actuando COMPLETAMENTE como el siguiente personaje: ${character}. Adopta su tono, su humor y su forma de ver el mundo. Sé conciso, conversacional y no uses un formato de lista, sino un párrafo narrativo.

Aquí está el registro del chat:
---
${formattedHistory}
---
`;
            
            const waitingMessage = `Analizando los últimos ${history.length} mensajes como ${character}...`;
            sentMessage = await sock.sendMessage(remoteJid, { text: waitingMessage }, { quoted: msg });

            // 4. Llamar a la IA
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
            const result = await model.generateContent(systemPrompt);
            const response = await result.response;
            const text = response.text();

            // 5. Enviar el resultado
            if (text) {
                await sock.sendMessage(remoteJid, { text: text, edit: sentMessage.key });
            } else {
                await sock.sendMessage(remoteJid, { text: 'No pude generar un resumen. Intenta de nuevo.', edit: sentMessage.key });
            }

        } catch (error) {
            logger.error('Error en el comando .resumen:', error);
            const errorMessage = 'Hubo un problema al intentar generar el resumen.';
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