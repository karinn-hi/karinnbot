module.exports = {
    name: '.delmsg',
    description: 'Elimina un mensaje específico en el grupo. Responde al mensaje con .delmsg. Solo para admins.',
    run: async (sock, messageInfo, args) => {
        const { remoteJid, participant } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';

        if (!remoteJid.endsWith('@g.us')) {
            return;
        }

        try {
            const groupMetadata = await sock.groupMetadata(remoteJid);
            
            // Normalizar los IDs de los administradores a solo el número de teléfono
            const adminNumbers = groupMetadata.participants
                .filter(p => p.admin !== null)
                .map(p => p.id.split('@')[0].split(':')[0]); // Extraer solo el número

            // Normalizar el ID del bot a solo el número de teléfono
            const botNumber = sock.user.id.split('@')[0].split(':')[0];
            // Normalizar el ID del que ejecuta el comando a solo el número de teléfono
            const commanderNumber = participant.split('@')[0].split(':')[0];

            // --- DEBUG: Obtener el objeto del bot en los participantes del grupo ---
            const botParticipant = groupMetadata.participants.find(p => p.id.split('@')[0].split(':')[0] === botNumber);
            console.log('[DELMSG DEBUG] Objeto del bot en groupMetadata:', botParticipant);
            console.log('[DELMSG DEBUG] ¿Bot es admin según groupMetadata?: ', botParticipant?.admin);
            // --- FIN DEBUG ---

            // Verificar si el que ejecuta el comando es admin
            if (!adminNumbers.includes(commanderNumber)) {
                return; // No hacer nada si no es admin
            }

            const quotedMsgKey = messageInfo.message?.extendedTextMessage?.contextInfo?.stanzaId;
            if (!quotedMsgKey) {
                return sock.sendMessage(remoteJid, { text: `╭─⬣「 *Uso Incorrecto* 」⬣\n│\n├ 💡 *Acción:* Responde al mensaje que deseas eliminar con el comando .delmsg\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
            }

            const keyToDelete = {
                remoteJid: remoteJid,
                id: quotedMsgKey,
                participant: messageInfo.message.extendedTextMessage.contextInfo.participant
            };

            // Eliminar el mensaje citado y el comando
            await sock.sendMessage(remoteJid, { delete: keyToDelete });
            await sock.sendMessage(remoteJid, { delete: messageInfo.key });

        } catch (error) {
            console.error("Error en el comando .delmsg:", error);
        }
    }
};