const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');
const { sleep } = require('../utils/utils');

module.exports = {
    name: '.agregarusuarios',
    description: 'Agrega todos los usuarios actuales del grupo a activity.json (solo admins).',
    isOwner: true, // O isGroupAdmin: true, dependiendo de la lógica de tu middleware
    run: async (sock, messageInfo, args, isAutomatic = false) => {
        const { remoteJid } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';
        const activityPath = path.join(__dirname, '..', 'activity.json');

        try {
            if (!isAutomatic) {
                await sock.sendPresenceUpdate('composing', remoteJid);
                await sock.sendMessage(remoteJid, { react: { text: '⏳', key: messageInfo.key } });
            }

            if (!remoteJid.endsWith('@g.us')) {
                if (!isAutomatic) {
                    await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Este comando solo funciona en grupos.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                    await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                }
                return;
            }

            let activityData = {};
            try {
                const fileContent = await fs.readFile(activityPath, 'utf8');
                if (fileContent) {
                    activityData = JSON.parse(fileContent);
                }
            } catch (error) {
                if (error.code === 'ENOENT') {
                    logger.info('activity.json no encontrado, se creará uno nuevo.');
                } else {
                    logger.error({ err: error }, 'Error al leer activity.json en .agregarusuarios:');
                    if (!isAutomatic) {
                        await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Ocurrió un error al leer los datos de actividad. Intenta de nuevo.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                        await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                    }
                    return;
                }
            }

            const groupMetadata = await sock.groupMetadata(remoteJid);
            if (!isAutomatic) {
                await sleep(1000); // Reducido para ejecuciones manuales
            } else {
                await sleep(60000); // Mantenemos la espera larga para ejecuciones automáticas
            }
            const currentParticipants = groupMetadata.participants;

            if (!activityData[remoteJid]) {
                activityData[remoteJid] = {};
            }

            let addedCount = 0;
            for (const participant of currentParticipants) {
                const jid = participant.id;
                if (!activityData[remoteJid][jid]) {
                    activityData[remoteJid][jid] = {
                        messageCount: 0,
                        lastMessageTimestamp: new Date().getTime()
                    };
                    addedCount++;
                }
            }

            await fs.writeFile(activityPath, JSON.stringify(activityData, null, 2));

            if (!isAutomatic) {
                if (addedCount > 0) {
                    await sock.sendMessage(remoteJid, { text: `╭─⬣「 ✅ Usuarios Agregados ✅ 」⬣\n│\n├ 💬 *Mensaje:* Se agregaron ${addedCount} usuarios nuevos a activity.json para este grupo.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                } else {
                    await sock.sendMessage(remoteJid, { text: `╭─⬣「 ℹ️ Info ℹ️ 」⬣\n│\n├ 💬 *Mensaje:* Todos los usuarios de este grupo ya estaban registrados en activity.json.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                }
                await sock.sendMessage(remoteJid, { react: { text: '✅', key: messageInfo.key } });
            }

        } catch (error) {
            logger.error({ err: error }, 'Error en el comando .agregarusuarios:');
            if (!isAutomatic) {
                let errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Ocurrió un error al intentar agregar usuarios.\n│          Asegúrate de que el bot sea administrador del grupo.\n│\n╰─⬣「 *${botName}* 」⬣`;
                
                if (error.output && error.output.statusCode === 403) {
                    errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No tengo permisos de administrador para obtener la lista de participantes. Por favor, hazme administrador del grupo.\n│\n╰─⬣「 *${botName}* 」⬣`;
                }

                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: messageInfo });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
            }
        } finally {
            if (!isAutomatic) {
                await sock.sendPresenceUpdate('available', remoteJid);
            }
        }
    },
};