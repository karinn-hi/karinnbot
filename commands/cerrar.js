const pollManager = require('../lib/pollManager');
const { BOT_NAME } = require('../config/config');
const logger = require('../utils/logger');

module.exports = {
    name: '.cerrar',
    public: true, // La verificación de permisos se hace dentro
    description: 'Cierra la encuesta activa y muestra los resultados finales.',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const senderId = message.key.participant || message.key.remoteJid;
        const botName = BOT_NAME || 'Bot';

        const poll = pollManager.getPoll(groupId);

        if (!poll) {
            return sock.sendMessage(groupId, { text: 'No hay ninguna encuesta activa para cerrar.' }, { quoted: message });
        }

        // Verificar permisos: solo el creador o un admin pueden cerrar
        const groupMetadata = await sock.groupMetadata(groupId);
        const sender = groupMetadata.participants.find(p => p.id === senderId);
        const isSenderAdmin = sender && ['admin', 'superadmin'].includes(sender.admin);

        if (poll.creator !== senderId && !isSenderAdmin) {
            return sock.sendMessage(groupId, { text: 'Solo la persona que creó la encuesta o un administrador pueden cerrarla.' }, { quoted: message });
        }

        // Calcular resultados finales (similar a .resultados)
        const voteCounts = new Array(poll.options.length).fill(0);
        for (const userId in poll.votes) {
            voteCounts[poll.votes[userId]]++;
        }

        // Encontrar la opción ganadora
        let winningIndex = -1;
        let maxVotes = -1;
        let isTie = false;
        for (let i = 0; i < voteCounts.length; i++) {
            if (voteCounts[i] > maxVotes) {
                maxVotes = voteCounts[i];
                winningIndex = i;
                isTie = false;
            } else if (voteCounts[i] === maxVotes && maxVotes > 0) {
                isTie = true;
            }
        }

        // Construir el mensaje final
        let resultsText = `╭─⬣「 🏁 ENCUESTA CERRADA 🏁 」⬣\n`;
        resultsText += `│\n`;
        resultsText += `├ ❓ *Pregunta:* ${poll.question}\n`;
        resultsText += `│\n`;
        resultsText += `├ *Resultados Finales:*\n`;
        poll.options.forEach((opt, index) => {
            resultsText += `├ ${index + 1}️⃣ ${opt} - *${voteCounts[index]} voto(s)*\n`;
        });
        resultsText += `│\n`;
        if (isTie) {
            resultsText += `├ 🏆 *Resultado:* ¡Hubo un empate!\n`;
        } else if (winningIndex !== -1) {
            resultsText += `├ 🏆 *Opción Ganadora:* ${poll.options[winningIndex]}\n`;
        } else {
            resultsText += `├ 🏆 *Resultado:* No se registraron votos.\n`;
        }
        resultsText += `│\n`;
        resultsText += `╰─⬣「 *${botName}* 」⬣`;

        // Cerrar la encuesta y enviar el mensaje
        pollManager.closePoll(groupId);
        await sock.sendMessage(groupId, { text: resultsText });
    }
};
