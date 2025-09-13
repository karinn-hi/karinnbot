const noteManager = require('../lib/noteManager');
const { BOT_NAME } = require('../config/config');

module.exports = {
    name: '.notes',
    public: true,
    description: 'Muestra todas las notas guardadas en el grupo.',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const botName = BOT_NAME || 'Bot';

        if (!groupId.endsWith('@g.us')) {
            return sock.sendMessage(groupId, { text: 'Este comando solo funciona en grupos.' }, { quoted: message });
        }

        const notes = noteManager.getNotes(groupId);

        if (notes.length === 0) {
            return sock.sendMessage(groupId, { text: 'No hay ninguna nota guardada en este grupo. ¡Los administradores pueden añadir una con `.addnote`!' }, { quoted: message });
        }

        let notesText = `╭─⬣「 📝 Notas del Grupo 📝 」⬣\n│\n`;
        notes.forEach((note, index) => {
            notesText += `├ *${index + 1}.* ${note}\n`;
        });
        notesText += `│\n╰─⬣「 *${botName}* 」⬣`;

        await sock.sendMessage(groupId, { text: notesText });
    }
};
