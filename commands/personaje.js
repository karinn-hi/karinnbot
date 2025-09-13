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
        if (error.code === 'ENOENT') {
            return {}; // Si el archivo no existe, devuelve un estado vacío
        }
        logger.error('Error al leer bot_state.json:', error);
        return {};
    }
}

// Función para escribir en el estado del bot
async function writeBotState(state) {
    try {
        await fs.writeFile(botStatePath, JSON.stringify(state, null, 2));
    } catch (error) {
        logger.error('Error al escribir en bot_state.json:', error);
    }
}

module.exports = {
    name: '.personaje',
    description: 'Establece la personalidad de la IA. Solo para admins. Uso: .personaje <nombre> | .personaje reset | .personaje',
    async run(sock, msg, args) {
        const { remoteJid, participant } = msg.key;

        // Verificar si es admin o el dueño
        const isUserOwner = isOwner(msg);
        let isAdmin = false;
        if (remoteJid.endsWith('@g.us')) {
            const groupMetadata = await sock.groupMetadata(remoteJid);
            const admins = groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id);
            isAdmin = admins.includes(participant);
        }

        if (!isAdmin && !isUserOwner) {
            return sock.sendMessage(remoteJid, { text: 'Este comando es solo para administradores.' }, { quoted: msg });
        }

        const action = args[0] ? args[0].toLowerCase() : 'ver';
        const characterName = args.join(' ');

        let currentState = await readBotState();

        if (action === 'reset') {
            // Resetea la personalidad
            delete currentState.ai_character;
            await writeBotState(currentState);
            await sock.sendMessage(remoteJid, { text: '✅ Personalidad de la IA reseteada a la normalidad.' }, { quoted: msg });

        } else if (action === 'ver' && args.length === 0) {
            // Muestra la personalidad actual
            if (currentState.ai_character) {
                await sock.sendMessage(remoteJid, { text: `🤖 La IA está actuando como: *${currentState.ai_character}*` }, { quoted: msg });
            } else {
                await sock.sendMessage(remoteJid, { text: '🤖 La IA está en modo neutral (sin personaje).' }, { quoted: msg });
            }
        } else {
            // Establece una nueva personalidad
            currentState.ai_character = characterName;
            await writeBotState(currentState);
            await sock.sendMessage(remoteJid, { text: `✅ Personalidad de la IA establecida como: *${characterName}*` }, { quoted: msg });
        }
    },
};
