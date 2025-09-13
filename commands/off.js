module.exports = {
    name: '.off',
    description: 'Cierra el grupo (solo admins pueden enviar mensajes). Solo para admins.',
    run: async (sock, messageInfo, args) => {
        const { remoteJid, participant } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';

        try {
            // 1. Send typing indicator
            await sock.sendPresenceUpdate('composing', remoteJid);

            // 2. React to the original message with a processing emoji
            await sock.sendMessage(remoteJid, { react: { text: '⏳', key: messageInfo.key } });

            // Verificar si es un grupo
            if (!remoteJid.endsWith('@g.us')) {
                const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* Este comando solo funciona en grupos.
│
╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: messageInfo });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            // Verificar si el que ejecuta el comando es admin
            const groupMetadata = await sock.groupMetadata(remoteJid);
            const admins = groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id);
            const isAdmin = admins.includes(participant);

            if (!isAdmin) {
                const adminOnlyMessage = `╭─⬣「 *Acceso Denegado* 」⬣
│
├ 🔒 *Razón:* Este comando es solo
│          para administradores.
│
╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: adminOnlyMessage }, { quoted: messageInfo });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            // Cerrar el grupo
            await sock.groupSettingUpdate(remoteJid, 'announcement');

            const successMessage = `╭─⬣「 🔒 *Grupo Cerrado* 🔒 」⬣
│
├ 💬 *Estado:* ¡Solo los administradores pueden enviar mensajes!
│
╰─⬣「 *${botName}* 」⬣`;
            await sock.sendMessage(remoteJid, { text: successMessage }, { quoted: messageInfo });

            // 3. Change reaction to success emoji
            await sock.sendMessage(remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            logger.error({ err: error }, 'Error en el comando .off:');
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* Ocurrió un error al intentar cerrar el grupo.
│          Asegúrate de que el bot sea administrador.
│
╰─⬣「 *${botName}* 」⬣`;
            await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: messageInfo });
            await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
        } finally {
            // Always set presence back to available
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    },
};