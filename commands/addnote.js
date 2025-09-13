const noteManager = require('../lib/noteManager');
const logger = require('../utils/logger');

module.exports = {
    name: '.addnote',
    public: false, // Restringido a admins por defecto
    description: 'Añade una nota a la pizarra del grupo. Uso: .addnote <texto>',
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
            return sock.sendMessage(groupId, { text: 'Debes ser administrador para añadir notas.' }, { quoted: message });
        }

        const noteText = args.join(' ');
        if (!noteText) {
            return sock.sendMessage(groupId, { text: 'Debes escribir el contenido de la nota. Ejemplo: `.addnote Regla #1: Ser amable`' }, { quoted: message });
        }

        noteManager.addNote(groupId, noteText);

        await sock.sendMessage(groupId, { text: '✅ Nota añadida correctamente.' }, { quoted: message });
    }
};
