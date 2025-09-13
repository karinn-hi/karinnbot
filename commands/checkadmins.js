module.exports = {
    name: '.checkadmins',
    description: 'Muestra los administradores del grupo y el ID del bot para diagnóstico.',
    run: async (sock, messageInfo, args) => {
        const { remoteJid } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';

        if (!remoteJid.endsWith('@g.us')) {
            return sock.sendMessage(remoteJid, { text: 'Este comando solo funciona en grupos.' }, { quoted: messageInfo });
        }

        try {
            const groupMetadata = await sock.groupMetadata(remoteJid);
            const admins = groupMetadata.participants.filter(p => p.admin !== null);
            const botId = sock.user.id;

            let responseText = `╭─⬣「 *🕵️‍♂️ Verificación de Admins (DEBUG)* 」⬣\n│\n`;
            responseText += `├ 🆔 *Mi ID detectado:*\n│   - ${botId}\n`;
            responseText += `│\n├ 👑 *Admins en este grupo (IDs completos):*\n`;

            if (admins.length > 0) {
                admins.forEach(admin => {
                    responseText += `│   - ${admin.id} (${admin.admin ? 'Super Admin' : 'Admin'})\n`; // Imprimir el ID completo
                });
            } else {
                responseText += `│   - No se encontraron admins.\n`;
            }
            
            responseText += `│\n╰─⬣「 *${botName}* 」⬣`;

            const mentions = admins.map(a => a.id);
            await sock.sendMessage(remoteJid, { text: responseText, mentions: mentions }, { quoted: messageInfo });

        } catch (error) {
            console.error("Error en .checkadmins:", error);
            await sock.sendMessage(remoteJid, { text: '❌ Ocurrió un error al verificar los administradores.' }, { quoted: messageInfo });
        }
    }
};