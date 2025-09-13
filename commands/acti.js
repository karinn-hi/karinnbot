const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');
const activityManager = require('../lib/activityManager');

module.exports = {
    name: '.acti',
    description: 'Muestra el top 10 de usuarios más activos del grupo.',
    run: async (sock, messageInfo, args) => {
        const { remoteJid } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';
        let sentLoadingMessage; // Declare sentLoadingMessage here

        try {
            // 1. Send typing indicator
            await sock.sendPresenceUpdate('composing', remoteJid);

            // 2. React to the original message with a processing emoji
            await sock.sendMessage(remoteJid, { react: { text: '⏳', key: messageInfo.key } });

            // Send initial loading message
            const loadingMessage = `╭─⬣「 *Calculando Actividad...* 」⬣
│
├ ⏳ Por favor, espera un momento.
│
╰─⬣「 *${botName}* 」⬣`;
            sentLoadingMessage = await sock.sendMessage(remoteJid, { text: loadingMessage }, { quoted: messageInfo });

            if (!remoteJid.endsWith('@g.us')) {
                const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* Este comando solo funciona en grupos.
│
╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            const activityData = activityManager.getActivity();
            const groupActivity = activityData[remoteJid];

            if (!groupActivity || Object.keys(groupActivity).length === 0) {
                const noDataGroupMessage = `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* Aún no hay datos de actividad en este grupo.
│
╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: noDataGroupMessage, edit: sentLoadingMessage.key });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            const sortedUsers = Object.entries(groupActivity)
                .map(([jid, data]) => ({ jid, ...data }))
                .sort((a, b) => b.messageCount - a.messageCount)
                .slice(0, 10);

            const medals = ['🥇', '🥈', '🥉'];
            const rankList = sortedUsers.map((user, index) => {
                const medal = medals[index] || '🏅';
                const userName = user.jid.split('@')[0];
                return `├ ${medal} ${index + 1}. @${userName} - ${user.messageCount} mensajes`;
            }).join('\n');

            const responseMessage = `╭─⬣「 *🏆 Top 10 de Actividad 🏆* 」⬣
│
${rankList}
│
╰─⬣「 *${botName}* 」⬣`;

            const mentions = sortedUsers.map(user => user.jid);
            await sock.sendMessage(remoteJid, { text: responseMessage, mentions: mentions, edit: sentLoadingMessage.key });

            // 3. Change reaction to success emoji
            await sock.sendMessage(remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            logger.error({ err: error }, 'Error en el comando .acti');
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* Ocurrió un error al obtener la actividad.
│
╰─⬣「 *${botName}* 」⬣`;
            // Ensure sentLoadingMessage is defined before trying to edit
            if (sentLoadingMessage) {
                await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
            } else {
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: messageInfo });
            }
            // Change reaction to error emoji
            await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
        } finally {
            // Always set presence back to available
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    }
};