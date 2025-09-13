module.exports = {
    name: '.pendejo',
    description: 'Elimina a un miembro del grupo. Responde al mensaje o menciónalo. Solo para admins.',
    run: async (sock, messageInfo, args) => {
        const { remoteJid, participant } = messageInfo.key;

        try {
            // 1. Send typing indicator
            await sock.sendPresenceUpdate('composing', remoteJid);

            // 2. React to the original message with a processing emoji
            await sock.sendMessage(remoteJid, { react: { text: '⏳', key: messageInfo.key } });

            // Verificar si es un grupo
            if (!remoteJid.endsWith('@g.us')) {
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return; // No hacer nada si no es un grupo
            }

            // Verificar si el que ejecuta el comando es admin
            const groupMetadata = await sock.groupMetadata(remoteJid);
            const admins = groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id);
            const isAdmin = admins.includes(participant);

            if (!isAdmin) {
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return; // No hacer nada si no es admin
            }

            // Identificar al usuario a eliminar (por mención o por respuesta)
            const mentionedJid = messageInfo.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
            const userToRemoveId = mentionedJid || messageInfo.message.extendedTextMessage?.contextInfo?.participant;

            if (!userToRemoveId) {
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return; // Si no se especifica a nadie, no hacer nada
            }

            // Verificar que el objetivo no sea un administrador
            const isTargetAdmin = admins.includes(userToRemoveId);
            if (isTargetAdmin) {
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return; // No se puede eliminar a un admin, no hacer nada
            }

            // Eliminar al usuario del grupo
            await sock.groupParticipantsUpdate(remoteJid, [userToRemoveId], 'remove');

            // 3. Change reaction to success emoji
            await sock.sendMessage(remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            logger.error({ err: error }, 'Error al eliminar miembro:');
            await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
        } finally {
            // Always set presence back to available
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    },
};