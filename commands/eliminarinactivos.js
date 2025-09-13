const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

module.exports = {
    name: '.eliminarinactivos',
    description: 'Elimina a los usuarios de la última lista de inactivos generada por .actimenos (solo admins).',
    isOwner: true,
    run: async (sock, messageInfo, args) => {
        const { remoteJid, participant } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';

        try {
            await sock.sendPresenceUpdate('composing', remoteJid);
            await sock.sendMessage(remoteJid, { react: { text: '⏳', key: messageInfo.key } });

            // La verificación de administrador se maneja en el middleware
            // La verificación de grupo también debería estar en un middleware, pero por ahora la dejamos aquí.
            if (!remoteJid.endsWith('@g.us')) {
                await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Este comando solo funciona en grupos.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            const groupMetadata = await sock.groupMetadata(remoteJid);

            // --- Leer la lista de usuarios a eliminar del archivo temporal ---
            const tempFilePath = path.join(__dirname, '..', 'temp', `actimenos_list_${remoteJid.split('@')[0]}_${participant.split('@')[0]}.json`);
            let usersToRemove = [];

            try {
                const fileContent = await fs.readFile(tempFilePath, 'utf8');
                usersToRemove = JSON.parse(fileContent);

                // Normalizar JIDs: eliminar espacios y asegurar formato correcto
                usersToRemove = usersToRemove.map(jid => jid.replace(/\s*@/g, '@').trim());

                if (!Array.isArray(usersToRemove) || usersToRemove.length === 0) {
                    await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No se encontró una lista válida de usuarios a eliminar. Por favor, ejecuta *.actimenos* primero para generar la lista.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                    await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                    return;
                }
            } catch (error) {
                if (error.code === 'ENOENT') {
                    await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No se encontró la lista de usuarios a eliminar. Por favor, ejecuta *.actimenos* primero para generar la lista.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                } else {
                    logger.error({ err: error }, 'Error al leer el archivo temporal de .eliminarinactivos:');
                    await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Ocurrió un error al procesar la lista de usuarios a eliminar. Intenta de nuevo.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                }
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            // --- FILTRAR ADMINS DE LA LISTA DE ELIMINACIÓN ---
            logger.info(`[DEBUG] Lista ANTES de filtrar: ${JSON.stringify(usersToRemove)}`);
            const adminJids = new Set(groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id));
            logger.info(`[DEBUG] Admins en el grupo: ${JSON.stringify(Array.from(adminJids))}`);
            const originalUserCount = usersToRemove.length;
            usersToRemove = usersToRemove.filter(jid => !adminJids.has(jid));
            logger.info(`[DEBUG] Lista DESPUÉS de filtrar: ${JSON.stringify(usersToRemove)}`);
            const filteredUserCount = usersToRemove.length;

            if (originalUserCount > filteredUserCount) {
                const adminsSkipped = originalUserCount - filteredUserCount;
                await sock.sendMessage(remoteJid, { text: `Se omitió la eliminación de ${adminsSkipped} administrador(es) de la lista.` });
            }

            if (usersToRemove.length === 0) {
                await sock.sendMessage(remoteJid, { text: "No hay usuarios para eliminar después de filtrar a los administradores." });
                return;
            }

            // Ejecutar eliminación
            const response = await sock.groupParticipantsUpdate(remoteJid, usersToRemove, 'remove');
            logger.info(`[DEBUG] Respuesta de groupParticipantsUpdate: ${JSON.stringify(response)}`);

            let removedCount = 0;
            let removedList = '';
            let notFoundCount = 0;
            let notFoundList = '';

            if (response && Array.isArray(response)) {
                for (const res of response) {
                    if (res.status === '200') {
                        removedCount++;
                        removedList += `- @${res.jid.split('@')[0]}\n`;
                    } else if (res.status === '404') {
                        notFoundCount++;
                        notFoundList += `- @${res.jid.split('@')[0]}\n`;
                        // Eliminar del activity.json si el usuario ya no está en el grupo
                        try {
                            const activityPath = path.join(__dirname, '..', 'activity.json');
                            let activityData = {};
                            if (fs.existsSync(activityPath)) {
                                const fileContent = await fs.readFile(activityPath, 'utf8');
                                if (fileContent) {
                                    activityData = JSON.parse(fileContent);
                                }
                            }
                            if (activityData[remoteJid] && activityData[remoteJid][res.jid]) {
                                delete activityData[remoteJid][res.jid];
                                await fs.writeFile(activityPath, JSON.stringify(activityData, null, 2));
                                logger.info(`Datos de actividad eliminados para ${res.jid} en el grupo ${remoteJid} (usuario no encontrado).`);
                            }
                        } catch (e) {
                            logger.error({ err: e }, `Error al limpiar activity.json para ${res.jid} en ${remoteJid}.`);
                        }
                    }
                }
            }

            let finalMessage = `╭─⬣「 ✅ *Reporte de Eliminación* 」⬣\n│\n`;

            if (removedCount > 0) {
                finalMessage += `├ 💬 *Eliminados:* ${removedCount} usuarios menos activos:
${removedList}`;
            }

            if (notFoundCount > 0) {
                finalMessage += `├ ⚠️ *No Encontrados:* ${notFoundCount} usuarios ya no estaban en el grupo:
${notFoundList}`;
            }

            if (removedCount === 0 && notFoundCount === 0) {
                finalMessage += `├ 💬 *Mensaje:* No se pudo eliminar a ningún usuario o todos ya habían salido del grupo.
`;
            }

            finalMessage += `│
╰─⬣「 *${botName}* 」⬣`;

            await sock.sendMessage(remoteJid, { text: finalMessage, mentions: usersToRemove }, { quoted: messageInfo });

            // --- Eliminar el archivo temporal después de la operación ---
            try {
                await fs.unlink(tempFilePath);
                logger.info(`Archivo temporal eliminado: ${tempFilePath}`);
            } catch (unlinkError) {
                logger.error({ err: unlinkError }, `Error al eliminar el archivo temporal: ${tempFilePath}`);
            }

            await sock.sendMessage(remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            logger.error({ err: error, fullError: JSON.stringify(error, null, 2) }, 'Error en el comando .eliminarinactivos:');
            let errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Ocurrió un error al intentar eliminar usuarios.\n│          Asegúrate de que el bot sea administrador y tenga los permisos necesarios.\n│\n╰─⬣「 *${botName}* 」⬣`;

            // Baileys puede lanzar errores con statusCode si el bot no es admin
            if (error.output && error.output.statusCode === 403) { // 403 Forbidden
                errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No tengo permisos de administrador para eliminar usuarios. Por favor, hazme administrador del grupo.\n│\n╰─⬣「 *${botName}* 」⬣`;
            } else if (error.message && error.message.includes('not a group participant')) {
                errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No puedo eliminar a un usuario que ya no está en el grupo.\n│\n╰─⬣「 *${botName}* 」⬣`;
            }
            
            await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: messageInfo });
            await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
        } finally {
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    },
};