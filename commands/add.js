
module.exports = {
    name: '.add',
    description: 'Agrega un usuario al grupo. Solo para admins. Uso: .add <número>',
    run: async (sock, messageInfo, args) => {
        const { remoteJid, participant } = messageInfo.key;

        // 1. Verificar si es un grupo
        if (!remoteJid.endsWith('@g.us')) {
            await sock.sendMessage(remoteJid, { text: 'Este comando solo se puede usar en grupos.' }, { quoted: messageInfo });
            return;
        }

        try {
            // 2. Obtener metadatos del grupo y verificar permisos
            const groupMetadata = await sock.groupMetadata(remoteJid);
            const admins = groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id);
            const userIsAdmin = admins.includes(participant);

            if (!userIsAdmin) {
                await sock.sendMessage(remoteJid, { text: '❌ Este comando es solo para administradores.' }, { quoted: messageInfo });
                return;
            }

            // Verificar si el bot es admin (implícito en el try-catch)

            // 3. Validar que se proporcionó un número
            if (!args[0]) {
                await sock.sendMessage(remoteJid, { text: 'Por favor, proporciona un número de teléfono. Uso: .add <número>' }, { quoted: messageInfo });
                return;
            }

            // 4. Procesar el número
            const numberToAdd = args[0].replace(/[+\s-]/g, ''); // Limpiar el número
            const userJid = `${numberToAdd}@s.whatsapp.net`;

            // 5. Ejecutar la acción de agregar
            const response = await sock.groupParticipantsUpdate(remoteJid, [userJid], 'add');
            
            // 6. Manejar la respuesta
            const result = response[0];
            
            if (result.status === '200') {
                await sock.sendMessage(remoteJid, { text: `✅ Se ha agregado a @${numberToAdd} al grupo.`, mentions: [userJid] }, { quoted: messageInfo });
            } else if (result.status === '403') {
                // El usuario tiene la privacidad activada, enviar enlace de invitación
                await sock.sendMessage(remoteJid, { text: `🔒 No se pudo agregar a @${numberToAdd} directamente por su privacidad. Generando enlace de invitación...`, mentions: [userJid] }, { quoted: messageInfo });
                const inviteCode = await sock.groupInviteCode(remoteJid);
                const inviteLink = `https://chat.whatsapp.com/${inviteCode}`;
                await sock.sendMessage(remoteJid, { text: `Aquí tienes el enlace para que se una:
${inviteLink}` }, { quoted: messageInfo });
            } else if (result.status === '409') {
                await sock.sendMessage(remoteJid, { text: `🤔 @${numberToAdd} ya es miembro de este grupo.`, mentions: [userJid] }, { quoted: messageInfo });
            } else {
                await sock.sendMessage(remoteJid, { text: `❌ Ocurrió un error al intentar agregar a @${numberToAdd}. Código de error: ${result.status}. Asegúrate de que el número sea correcto.`, mentions: [userJid] }, { quoted: messageInfo });
            }

        } catch (error) {
            console.error('Error en el comando .add:', error);
            await sock.sendMessage(remoteJid, { text: '❌ Ocurrió un error. Asegúrate de que el número de teléfono sea válido y esté en el formato internacional (ej: 5491122334455).' }, { quoted: messageInfo });
        }
    },
};
