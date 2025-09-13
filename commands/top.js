const activityManager = require('../lib/activityManager');
const { BOT_NAME } = require('../config/config');
const logger = require('../utils/logger');

module.exports = {
    name: '.top',
    description: 'Muestra el ranking de puntos de todos los participantes del grupo actual. Solo para admins.',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const senderId = message.key.participant;
        const botName = BOT_NAME || 'Bot';

        if (!groupId.endsWith('@g.us')) {
            await sock.sendMessage(groupId, { text: 'Este comando solo funciona en grupos.' }, { quoted: message });
            return;
        }

        try {
            // --- Admin Check ---
            const groupMetadata = await sock.groupMetadata(groupId);
            const admins = groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id);
            if (!admins.includes(senderId)) {
                return sock.sendMessage(groupId, { text: 'Este comando es solo para administradores.' }, { quoted: message });
            }

            const allActivity = activityManager.getActivity();
            const groupActivity = allActivity[groupId];

            if (!groupActivity || Object.keys(groupActivity).length === 0) {
                await sock.sendMessage(groupId, { text: `╭─⬣「 📢 Aviso 」⬣
│
├ 💬 *Mensaje:* No hay actividad registrada en este grupo todavía.
│
╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
                return;
            }

            const sortedUsers = Object.entries(groupActivity)
                .map(([id, data]) => ({ id, count: data.messageCount || 0 }))
                .sort((a, b) => b.count - a.count);

            if (sortedUsers.length === 0) {
                await sock.sendMessage(groupId, { text: `╭─⬣「 📢 Aviso 」⬣
│
├ 💬 *Mensaje:* Aún no hay datos de actividad para mostrar.
│
╰─⬣「 *${botName}* 」⬣` }, { quoted: message });
                return;
            }

            let responseText = `╭─⬣「 🏆 Ranking de Puntos 🏆 」⬣
│
`;
            const mentions = [];

            sortedUsers.forEach((user, index) => {
                const userTag = `@${user.id.split('@')[0]}`;
                const medal = getMedal(index);
                responseText += `├ ${medal} ${userTag} - 💰 ${user.count} puntos
`;
                mentions.push(user.id);
            });

            responseText += `│
╰─⬣「 *${botName}* 」⬣`;

            await sock.sendMessage(groupId, { text: responseText, mentions: mentions }, { quoted: message });

        } catch (error) {
            logger.error('Error al ejecutar el comando .top', { err: error });
            await sock.sendMessage(groupId, { text: 'Ocurrió un error al intentar obtener el ranking de puntos.' }, { quoted: message });
        }
    }
};

function getMedal(index) {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return `*${index + 1}.*`; // Usar un formato más visible para el resto
}

