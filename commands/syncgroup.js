const activityManager = require('../lib/activityManager');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');

module.exports = {
    name: '.syncgroup',
    public: false, // Solo para administradores, no es público
    description: 'Sincroniza la lista de actividad con los miembros actuales del grupo. Añade nuevos y elimina a los que ya no están.',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const senderId = message.key.participant || message.key.remoteJid;
        const botName = BOT_NAME || 'Bot';

        // 1. Verificar que es un grupo
        if (!groupId.endsWith('@g.us')) {
            await sock.sendMessage(groupId, { text: 'Este comando solo se puede usar en grupos.' }, { quoted: message });
            return;
        }

        try {
            // 2. Verificar que el remitente es administrador del grupo
            const groupMetadata = await sock.groupMetadata(groupId);
            const sender = groupMetadata.participants.find(p => p.id === senderId);

            if (!sender || !['admin', 'superadmin'].includes(sender.admin)) {
                await sock.sendMessage(groupId, { text: 'Debes ser administrador del grupo para usar este comando.' }, { quoted: message });
                return;
            }

            // 3. Obtener listas de miembros
            const currentMemberIds = new Set(groupMetadata.participants.map(p => p.id));
            const allActivity = activityManager.getActivity();
            const groupActivity = allActivity[groupId] || {};
            const trackedMemberIds = Object.keys(groupActivity);

            let addedCount = 0;
            let removedCount = 0;

            // 4. Añadir miembros nuevos que no están en la lista de actividad
            for (const memberId of currentMemberIds) {
                if (!groupActivity[memberId]) {
                    groupActivity[memberId] = {
                        messageCount: 0,
                        lastMessageTimestamp: null
                    };
                    addedCount++;
                    logger.info(`[Sync] Miembro añadido a la actividad: ${memberId} en el grupo ${groupId}`);
                }
            }

            // 5. Eliminar miembros de la actividad que ya no están en el grupo
            for (const trackedId of trackedMemberIds) {
                if (!currentMemberIds.has(trackedId)) {
                    delete groupActivity[trackedId];
                    removedCount++;
                    logger.info(`[Sync] Miembro eliminado de la actividad: ${trackedId} del grupo ${groupId}`);
                }
            }

            // 6. Guardar los cambios
            if (addedCount > 0 || removedCount > 0) {
                allActivity[groupId] = groupActivity;
                await activityManager.setActivity(allActivity);
            }

            // 7. Enviar mensaje de confirmación
            let responseText = `╭─⬣「 ✅ Sincronización Completada 」⬣\n│\n`;
            responseText += `├ 👤 *Miembros añadidos:* ${addedCount}\n`;
            responseText += `├ 🗑️ *Miembros eliminados:* ${removedCount}\n`;
            responseText += `│\n╰─⬣「 *${botName}* 」⬣`;

            await sock.sendMessage(groupId, { text: responseText }, { quoted: message });

        } catch (error) {
            logger.error(`Error en el comando .syncgroup: ${error.message}`, { err: error });
            await sock.sendMessage(groupId, { text: 'Ocurrió un error al sincronizar la lista de miembros.' }, { quoted: message });
        }
    }
};