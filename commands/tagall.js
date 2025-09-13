module.exports = {
    name: '.tag',
    description: 'Menciona a todos en el grupo con un mensaje. Solo para admins. Uso: .tagall <tu_mensaje>',
    run: async (sock, messageInfo, args) => {
        const { remoteJid, participant } = messageInfo.key;

        try {
            // 1. Send typing indicator
            await sock.sendPresenceUpdate('composing', remoteJid);

            // 2. React to the original message with a processing emoji
            await sock.sendMessage(remoteJid, { react: { text: '⏳', key: messageInfo.key } });

            // Verificar si es un grupo
            if (!remoteJid.endsWith('@g.us')) {
                await sock.sendMessage(remoteJid, { text: '*Error:* Este comando solo funciona en grupos.' }, { quoted: messageInfo });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            // Verificar si el que ejecuta el comando es admin
            const groupMetadata = await sock.groupMetadata(remoteJid);
            const admins = groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id);
            const isAdmin = admins.includes(participant);

            if (!isAdmin) {
                await sock.sendMessage(remoteJid, { text: '*Acceso Denegado:* Este comando es solo para administradores.' }, { quoted: messageInfo });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            // Obtener el mensaje para etiquetar
            const messageText = args.join(' ');
            if (!messageText) {
                await sock.sendMessage(remoteJid, { text: '*Uso Correcto:* Por favor, escribe un mensaje. Ej: `.tagall ¡Reunión importante!`' }, { quoted: messageInfo });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            // Obtener todos los miembros del grupo para mencionarlos
            const participants = groupMetadata.participants.map(p => p.id);

            // Construir el mensaje final en negrita
            const finalMessage = `*${messageText}*`;

            // Enviar el mensaje con el texto y las menciones
            await sock.sendMessage(remoteJid, {
                text: finalMessage,
                mentions: participants
            });

            // 3. Change reaction to success emoji
            await sock.sendMessage(remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            console.error('Error en el comando .tagall:', error);
            await sock.sendMessage(remoteJid, { text: '*Error:* Ocurrió un problema al intentar etiquetar a todos.' }, { quoted: messageInfo });
            await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
        } finally {
            // Always set presence back to available
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    },
};