const { isOwner } = require('./ownerOnly');
const logger = require('../utils/logger');

/**
 * Revisa mensajes en busca de enlaces de invitación de WhatsApp y toma medidas.
 * Sigue un enfoque de "actuar primero": intenta la acción y maneja el error si falla (ej. no es admin).
 * @param {import('@whiskeysockets/baileys').WASocket} sock - El socket de Baileys.
 * @param {import('@whiskeysockets/baileys').WAMessage} messageInfo - La información del mensaje.
 */
async function checkAndHandleAntiLink(sock, messageInfo) {
    const { remoteJid, participant, fromMe } = messageInfo.key;
    const messageText = messageInfo.message?.conversation || messageInfo.message?.extendedTextMessage?.text || '';

    const groupInviteLinkRegex = /(?:https?:\/\/)?(?:www\.)?(?:chat\.)?whatsapp\.com\/(?:invite\/)?([a-zA-Z0-9_-]{22,})/i;

    // 1. Salir si no es un grupo o no contiene un enlace de invitación.
    if (!remoteJid.endsWith('@g.us') || !groupInviteLinkRegex.test(messageText)) {
        return;
    }

    // 2. Ignorar los mensajes del propio bot.
    if (fromMe) {
        return;
    }

    logger.info(`[Anti-Link] Detectado posible enlace en ${remoteJid} por ${participant}.`);

    try {
        // Es CRUCIAL obtener los metadatos para no expulsar a otros admins.
        const groupMetadata = await sock.groupMetadata(remoteJid);
        const admins = groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id);

        // 3. Verificar si el autor del mensaje es dueño del bot o admin del grupo.
        const authorIsOwner = isOwner({ key: { participant } });
        const authorIsAdmin = admins.includes(participant);

        if (authorIsOwner || authorIsAdmin) {
            logger.info(`[Anti-Link] Ignorado: El autor (${participant}) es dueño o admin.`);
            return;
        }

        // 4. ¡ACCIÓN DIRECTA! Intentar expulsar y eliminar sin verificar si el bot es admin.
        logger.warn(`[Anti-Link] ¡ACCIÓN! Intentando expulsar a ${participant} de ${remoteJid} y borrar su mensaje.`);

        // Expulsar al usuario
        await sock.groupParticipantsUpdate(remoteJid, [participant], "remove");

        // Eliminar el mensaje con el enlace
        await sock.sendMessage(remoteJid, { delete: messageInfo.key });

    } catch (error) {
        // Si la operación falla (muy probablemente porque el bot no es admin),
        // el error se captura aquí. El bot no se cae y no envía spam al grupo.
        logger.error(`[Anti-Link] Falló la acción en ${remoteJid}. Causa probable: el bot no es admin. Error: ${error.message}`);
    }
}

module.exports = { checkAndHandleAntiLink };


