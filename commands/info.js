module.exports = {
    name: '.info',
    description: 'Muestra la descripción del grupo.',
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
            const loadingMessage = `╭─⬣「 *Cargando Información del Grupo...* 」⬣
│
├ ⏳ Por favor, espera un momento.
│
╰─⬣「 *${botName}* 」⬣`;
            sentLoadingMessage = await sock.sendMessage(remoteJid, { text: loadingMessage }, { quoted: messageInfo });

            // Verificar si es un grupo
            if (!remoteJid.endsWith('@g.us')) {
                const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* Este comando solo funciona en grupos.
│
╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
                await sock.sendMessage(remoteJid, { delete: messageInfo.key }); // Delete original command
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            // Obtener la metadata del grupo
            const groupMetadata = await sock.groupMetadata(remoteJid);
            const groupDesc = groupMetadata.desc;

            // Preparar el mensaje de respuesta
            const responseText = groupDesc ? `╭─⬣「 📝 *Descripción del Grupo* 📝 」⬣\n│\n${groupDesc}\n│\n╰─⬣「 *${botName}* 」⬣` : `╭─⬣「 ❌ Sin Descripción ❌ 」⬣\n│\n├ 💬 *Mensaje:* Este grupo no tiene una descripción.\n│\n╰─⬣「 *${botName}* 」⬣`;

            // Edit the loading message with the final description
            await sock.sendMessage(remoteJid, { text: responseText, edit: sentLoadingMessage.key });

            // Eliminar el mensaje de comando original
            await sock.sendMessage(remoteJid, { delete: messageInfo.key });

            // 3. Change reaction to success emoji
            await sock.sendMessage(remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            logger.error({ err: error }, 'Error en el comando .info:');
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* Ocurrió un error al obtener la descripción del grupo.
│
╰─⬣「 *${botName}* 」⬣`;
            // Ensure sentLoadingMessage is defined before trying to edit
            if (sentLoadingMessage) {
                await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
            } else {
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: messageInfo });
            }
            await sock.sendMessage(remoteJid, { delete: messageInfo.key }); // Delete original command
            // Change reaction to error emoji
            await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
        } finally {
            // Always set presence back to available
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    },
};