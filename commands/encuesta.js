const pollManager = require('../lib/pollManager');
const { BOT_NAME } = require('../config/config');
const logger = require('../utils/logger');

module.exports = {
    name: '.encuesta',
    public: true,
    description: 'Crea una encuesta. Uso: .encuesta Pregunta | Opción 1 | Opción 2',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const creatorId = message.key.participant || message.key.remoteJid;
        const botName = BOT_NAME || 'Bot';

        if (!groupId.endsWith('@g.us')) {
            return sock.sendMessage(groupId, { text: 'Las encuestas solo se pueden crear en grupos.' }, { quoted: message });
        }

        if (pollManager.getPoll(groupId)) {
            return sock.sendMessage(groupId, { text: 'Ya hay una encuesta activa en este grupo. Ciérrala con `.cerrar` antes de crear una nueva.' }, { quoted: message });
        }

        const text = args.join(' ');
        const parts = text.split('|').map(p => p.trim());

        if (parts.length < 3) {
            return sock.sendMessage(groupId, { text: 'Formato incorrecto. Uso: `.encuesta Pregunta | Opción 1 | Opción 2`' }, { quoted: message });
        }

        const [question, ...options] = parts;

        const success = pollManager.createPoll(groupId, question, options, creatorId);

        if (success) {
            let pollText = `╭─⬣「 📊 ¡NUEVA ENCUESTA! 📊 」⬣\n`;
            pollText += `│\n`;
            pollText += `├ ❓ *Pregunta:* ${question}\n`;
            pollText += `│\n`;
            options.forEach((opt, index) => {
                pollText += `├ ${index + 1}️⃣ ${opt}\n`;
            });
            pollText += `│\n`;
            pollText += `├ 🗳️ *Para votar, usa el comando .votar <número>*\n`;
            pollText += `│   (Ejemplo: .votar 1)\n`;
            pollText += `│\n`;
            pollText += `╰─⬣「 *${botName}* 」⬣`;

            await sock.sendMessage(groupId, { text: pollText });
        } else {
            // Esto no debería pasar si ya comprobamos antes, pero por si acaso.
            await sock.sendMessage(groupId, { text: 'No se pudo crear la encuesta. Puede que ya haya una activa.' }, { quoted: message });
        }
    }
};