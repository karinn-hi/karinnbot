const fs = require('fs').promises;
const path = require('path');
const moment = require('moment');
const logger = require('../utils/logger');
const activityManager = require('../lib/activityManager');
moment.locale('es');

module.exports = {
    name: '.actimenos',
    description: 'Muestra el top 10 de usuarios menos activos del grupo.',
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
            const loadingMessage = `╭─⬣「 *Calculando Menos Activos...* 」⬣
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
            console.log('DEBUG: groupActivity:', groupActivity);
            logger.debug({ groupActivity }, 'Contenido de groupActivity antes de procesar');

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
                .map(([jid, data]) => ({
                    jid,
                    messageCount: data.messageCount || 0,
                    lastMessageTimestamp: data.lastMessageTimestamp || 0
                }))
                .sort((a, b) => {
                    if (a.lastMessageTimestamp !== b.lastMessageTimestamp) {
                        return a.lastMessageTimestamp - b.lastMessageTimestamp; // El más antiguo primero
                    }
                    return a.messageCount - b.messageCount; // El que tiene menos mensajes primero
                })
                .slice(0, 10);
            logger.debug({ sortedUsers }, 'Contenido de sortedUsers antes de map');

            const rankList = sortedUsers.map((user, index) => {
                const userName = user.jid.split('@')[0];
                const lastSeen = user.lastMessageTimestamp ? moment(user.lastMessageTimestamp).fromNow() : 'Nunca';
                return `├ ${index + 1}. @${userName} (${user.messageCount} msgs, visto ${lastSeen})`;
            }).join('\n');

            const responseMessage = `╭─⬣「 *👻 Top 10 Menos Activos 👻* 」⬣
│
${rankList}
│
╰─⬣「 *${botName}* 」⬣`;

            const mentions = sortedUsers.map(user => user.jid);
            await sock.sendMessage(remoteJid, { text: responseMessage, mentions: mentions, edit: sentLoadingMessage.key });

            // Guardar la lista de usuarios menos activos en un archivo temporal
            const tempDir = path.join(__dirname, '..', 'temp');
            await fs.mkdir(tempDir, { recursive: true }); // Asegurarse de que el directorio temp exista
            const tempFilePath = path.join(tempDir, `actimenos_list_${remoteJid.split('@')[0]}_${messageInfo.key.participant.split('@')[0]}.json`);
            
            const usersToEliminate = sortedUsers.map(user => user.jid);
            await fs.writeFile(tempFilePath, JSON.stringify(usersToEliminate, null, 2));

            const followUpMessage = `╭─⬣「 ✅ *Lista Generada* ✅ 」⬣
│
├ 💬 *Mensaje:* La lista de los 10 usuarios menos activos ha sido guardada.
│          Para eliminarlos, envía: *.eliminarinactivos*
│
╰─⬣「 *${botName}* 」⬣`;
            await sock.sendMessage(remoteJid, { text: followUpMessage }, { quoted: sentLoadingMessage });

            // 3. Change reaction to success emoji
            await sock.sendMessage(remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            logger.error({ err: error }, 'Error en el comando .actimenos:');
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Ocurrió un error al obtener la actividad.\n│\n╰─⬣「 *${botName}* 」⬣`;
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