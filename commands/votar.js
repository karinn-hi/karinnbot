const pollManager = require('../lib/pollManager');
const logger = require('../utils/logger');

module.exports = {
    name: '.votar',
    public: true,
    description: 'Vota en la encuesta activa. Uso: .votar <número>',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const voterId = message.key.participant || message.key.remoteJid;

        const poll = pollManager.getPoll(groupId);

        if (!poll) {
            return sock.sendMessage(groupId, { text: 'No hay ninguna encuesta activa en este momento.' }, { quoted: message });
        }

        const voteNumber = parseInt(args[0], 10);
        if (isNaN(voteNumber) || voteNumber < 1 || voteNumber > poll.options.length) {
            return sock.sendMessage(groupId, { text: `Opción inválida. Debes votar por un número entre 1 y ${poll.options.length}.` }, { quoted: message });
        }

        const voteIndex = voteNumber - 1;
        const result = pollManager.addVote(groupId, voterId, voteIndex);

        if (result === 'success') {
            // Reaccionar al mensaje para confirmar el voto
            await sock.sendMessage(groupId, {
                react: {
                    text: '✅',
                    key: message.key
                }
            });
        } else {
            // Este caso es por si la lógica falla, en teoría no debería llegar aquí.
            await sock.sendMessage(groupId, { text: 'Hubo un error al registrar tu voto.' }, { quoted: message });
        }
    }
};
