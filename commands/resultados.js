const pollManager = require('../lib/pollManager');
const { BOT_NAME } = require('../config/config');

module.exports = {
    name: '.resultados',
    public: true,
    description: 'Muestra los resultados actuales de la encuesta.',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const botName = BOT_NAME || 'Bot';

        const poll = pollManager.getPoll(groupId);

        if (!poll) {
            return sock.sendMessage(groupId, { text: 'No hay ninguna encuesta activa para mostrar resultados.' }, { quoted: message });
        }

        const voteCounts = new Array(poll.options.length).fill(0);
        for (const userId in poll.votes) {
            const voteIndex = poll.votes[userId];
            if (voteIndex >= 0 && voteIndex < poll.options.length) {
                voteCounts[voteIndex]++;
            }
        }

        let resultsText = `╭─⬣「 📊 Resultados Parciales 📊 」⬣\n`;
        resultsText += `│\n`;
        resultsText += `├ ❓ *Pregunta:* ${poll.question}\n`;
        resultsText += `│\n`;
        poll.options.forEach((opt, index) => {
            resultsText += `├ ${index + 1}️⃣ ${opt} - *${voteCounts[index]} voto(s)*\n`;
        });
        resultsText += `│\n`;
        resultsText += `╰─⬣「 *${botName}* 」⬣`;

        await sock.sendMessage(groupId, { text: resultsText });
    }
};
