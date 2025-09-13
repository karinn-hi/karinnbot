const activityManager = require('../lib/activityManager');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');

// --- Configuración del Sistema de Niveles ---

// La fórmula para calcular el nivel.
// Con (count / 15), se necesita:
// Nivel 1: 15 mensajes
// Nivel 2: 60 mensajes
// Nivel 3: 135 mensajes
// Nivel 10: 1500 mensajes
const calculateLevel = (count) => Math.floor(Math.sqrt(count / 15));

// Los nombres de los rangos según el nivel
const RANK_NAMES = [
    'Novato/a',           // Nivel 0
    'Aprendiz',           // Nivel 1
    'Habitual',           // Nivel 2
    'Charlatán/a',        // Nivel 3
    'Participante',       // Nivel 4
    'Activo/a',           // Nivel 5
    'Pilar del Grupo',    // Nivel 6
    'Veterano/a',         // Nivel 7
    'Maestro/a',          // Nivel 8
    'Leyenda',            // Nivel 9
    'Dios/a del Chat'     // Nivel 10+
];

const getRankName = (level) => RANK_NAMES[Math.min(level, RANK_NAMES.length - 1)];

// --- Cooldown ---
const COOLDOWN_MINUTES = 60; // Cambiado a 1 hora
const cooldowns = new Map();

// --- Implementación del Comando ---

module.exports = {
    name: '.rank',
    public: true,
    description: 'Muestra tu nivel y rango en el grupo basado en tu actividad.',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const botName = BOT_NAME || 'Bot';
        const senderId = message.key.participant || message.key.remoteJid;

        // --- Verificación de Cooldown ---
        if (cooldowns.has(senderId)) {
            const lastUsed = cooldowns.get(senderId);
            const now = Date.now();
            const timeDiff = now - lastUsed;
            const cooldownMs = COOLDOWN_MINUTES * 60 * 1000;

            if (timeDiff < cooldownMs) {
                const timeLeft = cooldownMs - timeDiff;
                const minutesLeft = Math.floor(timeLeft / 60000);
                const secondsLeft = Math.floor((timeLeft % 60000) / 1000);

                const cooldownMessage = `╭─⬣「 ⏳ Cooldown Activo ⏳ 」⬣
│
├ ⏱️ *Comando:* .rank
├ 💬 *Mensaje:* Por favor, espera un momento.
├ 🕒 *Tiempo Restante:* ${minutesLeft}m ${secondsLeft}s
│
╰─⬣「 *${botName}* 」⬣`;
                
                await sock.sendMessage(groupId, { text: cooldownMessage }, { quoted: message });
                return;
            }
        }

        if (!groupId.endsWith('@g.us')) {
            await sock.sendMessage(groupId, { text: 'Este comando solo funciona en grupos.' }, { quoted: message });
            return;
        }

        try {
            // Determinar a qué usuario chequear: el mencionado o el remitente
            const mentionedJid = message.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
            const targetId = mentionedJid || senderId; // Usar senderId aquí
            const userTag = `@${targetId.split('@')[0]}`;

            const allActivity = activityManager.getActivity();
            const groupActivity = allActivity[groupId];
            const userData = groupActivity?.[targetId];

            if (!userData || userData.messageCount === 0) {
                const noActivityMsg = mentionedJid
                    ? `El usuario ${userTag} todavía no tiene actividad registrada.`
                    : 'Aún no tienes actividad registrada en este grupo. ¡Empieza a participar!';
                await sock.sendMessage(groupId, { text: `╭─⬣「 📢 Aviso 」⬣
│
├ 💬 *Mensaje:* ${noActivityMsg}
│
╰─⬣「 *${botName}* 」⬣`, mentions: [targetId] }, { quoted: message });
                return;
            }

            const messageCount = userData.messageCount;
            const level = calculateLevel(messageCount);
            const rankName = getRankName(level);

            // Calcular progreso para el siguiente nivel
            const xpForCurrentLevel = (level ** 2) * 15;
            const xpForNextLevel = ((level + 1) ** 2) * 15;
            const progressInLevel = messageCount - xpForCurrentLevel;
            const totalXpForLevel = xpForNextLevel - xpForCurrentLevel;
            const progressPercentage = totalXpForLevel > 0 ? (progressInLevel / totalXpForLevel) * 100 : 0;
            const messagesToNextLevel = xpForNextLevel - messageCount;

            // Crear la barra de progreso
            const barLength = 15;
            const filledBlocks = Math.round((progressPercentage / 100) * barLength);
            const emptyBlocks = barLength - filledBlocks;
            const progressBar = '█'.repeat(filledBlocks) + '░'.repeat(emptyBlocks);

            // Construir el mensaje de respuesta
            let responseText = `╭─⬣「 🎖️ Rango de ${userTag} 」⬣
`;
            responseText += `│
`;
            responseText += `├ ✨ *Nivel:* ${level} (${rankName})
`;
            responseText += `├ 📈 *Mensajes:* ${messageCount}
`;
            responseText += `│
`;
            responseText += `├ 🎯 *Progreso al Nivel ${level + 1}:*
`;
            responseText += `├ [${progressBar}] ${progressPercentage.toFixed(1)}%
`;
            responseText += `├ (Faltan ${messagesToNextLevel} mensajes)
`;
            responseText += `│
`;
            responseText += `╰─⬣「 *${botName}* 」⬣`;

            await sock.sendMessage(groupId, { text: responseText, mentions: [targetId] }, { quoted: message });

            // --- Actualizar Cooldown ---
            // Solo actualizar si el comando fue exitoso y no se chequeó a otro usuario
            if (!mentionedJid) {
                cooldowns.set(senderId, Date.now());
            }

        } catch (error) {
            logger.error('Error al ejecutar el comando .rank', { err: error });
            await sock.sendMessage(groupId, { text: 'Ocurrió un error al obtener el rango.' }, { quoted: message });
        }
    }
};
