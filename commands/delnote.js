const noteManager = require('../lib/noteManager');
const logger = require('../utils/logger');

module.exports = {
    name: '.delnote',
    public: false, // Restringido a admins
    description: 'Elimina una nota de la pizarra. Uso: .delnote <número>',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const senderId = message.key.participant || message.key.remoteJid;

        if (!groupId.endsWith('@g.us')) {
            return sock.sendMessage(groupId, { text: 'Este comando solo funciona en grupos.' }, { quoted: message });
        }

        // Verificar si el remitente es admin
        const groupMetadata = await sock.groupMetadata(groupId);
        const sender = groupMetadata.participants.find(p => p.id === senderId);
        if (!sender || !['admin', 'superadmin'].includes(sender.admin)) {
            return sock.sendMessage(groupId, { text: 'Debes ser administrador para eliminar notas.' }, { quoted: message });
        }

        const noteNumber = parseInt(args[0], 10);
        if (isNaN(noteNumber) || noteNumber < 1) {
            return sock.sendMessage(groupId, { text: 'Formato incorrecto. Debes indicar el número de la nota que quieres borrar. Ejemplo: `.delnote 3`' }, { quoted: message });
        }

        const noteIndex = noteNumber - 1;
        const success = noteManager.deleteNote(groupId, noteIndex);

        if (success) {
            await sock.sendMessage(groupId, { text: `✅ Nota número ${noteNumber} eliminada.` }, { quoted: message });
        } else {
            await sock.sendMessage(groupId, { text: `No se encontró la nota número ${noteNumber}. Usa el comando `.notes` para ver la lista.` }, { quoted: message });
        }
    }
};