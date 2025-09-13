const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');
const { isOwner } = require('../middlewares/ownerOnly');

const COOLDOWN_SECONDS = 60;
const cooldowns = new Map();

module.exports = {
    name: '.ruletarusa',
    public: true,
    description: 'Juega a la ruleta rusa. Si pierdes, serás eliminado del grupo.',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const senderId = message.key.participant;
        const botName = BOT_NAME || 'Bot';

        // 1. Solo para grupos
        if (!groupId.endsWith('@g.us')) {
            return sock.sendMessage(groupId, { text: 'Este juego solo se puede usar en grupos.' }, { quoted: message });
        }

        // 2. Cooldown
        if (cooldowns.has(senderId)) {
            const lastUsed = cooldowns.get(senderId);
            const now = Date.now();
            const timeDiff = now - lastUsed;
            const cooldownMs = COOLDOWN_SECONDS * 1000;

            if (timeDiff < cooldownMs) {
                const timeLeft = Math.ceil((cooldownMs - timeDiff) / 1000);
                return sock.sendMessage(groupId, { text: `⏳ Debes esperar ${timeLeft} segundos para volver a jugar.` }, { quoted: message });
            }
        }

        let sentMessage;
        try {
            // 3. Verificar si el jugador es el dueño del bot
            if (isOwner(message)) {
                return sock.sendMessage(groupId, { text: 'El Creador es inmortal y no puede jugar a la ruleta rusa.' }, { quoted: message });
            }

            // Iniciar cooldown ahora
            cooldowns.set(senderId, Date.now());

            const playerName = senderId.split('@')[0];
            const userTag = `@${playerName}`;

            // Mensaje inicial
            const initialMessage = `╭─⬣「 🔫 Ruleta Rusa 🔫 」⬣
│
├ 👤 *Jugador:* ${userTag}
├ 💬 *Acción:* Gira el cilindro y contiene la respiración...
│
╰─⬣「 *${botName}* 」⬣`;

            sentMessage = await sock.sendMessage(groupId, { text: initialMessage, mentions: [senderId] });

            // Pausa dramática
            await new Promise(resolve => setTimeout(resolve, 3000));

            const chambers = 6;
            const roll = Math.floor(Math.random() * chambers);

            if (roll === 0) { // 1 de 6 probabilidades
                const bangMessage = `╭─⬣「 💥 ¡BANG! 💥 」⬣
│
├ 👤 *Jugador:* ${userTag}
├ ☠️ *Resultado:* El revólver se ha disparado.
├ 💬 *Mensaje:* Adiós...
│
╰─⬣「 *${botName}* 」⬣`;

                await sock.sendMessage(groupId, { text: bangMessage, edit: sentMessage.key, mentions: [senderId] });
                await sock.groupParticipantsUpdate(groupId, [senderId], "remove");
                logger.info(`Usuario ${senderId} eliminado por ruleta rusa en el grupo ${groupId}`);

            } else { // Sobrevive
                const clickMessage = `╭─⬣「 ✅ Click... ✅ 」⬣
│
├ 👤 *Jugador:* ${userTag}
├ ✨ *Resultado:* El revólver no se disparó.
├ 💬 *Mensaje:* Has sobrevivido... por ahora.
│
╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(groupId, { text: clickMessage, edit: sentMessage.key, mentions: [senderId] });
            }

        } catch (error) {
            logger.error('Error en el comando .ruletarusa:', error);
            const errorMessage = 'Ocurrió un error durante el juego. Es posible que no sea administrador.';
            // Si sentMessage existe, edítalo con el error. Si no, envía un nuevo mensaje.
            if (sentMessage) {
                await sock.sendMessage(groupId, { text: errorMessage, edit: sentMessage.key });
            } else {
                await sock.sendMessage(groupId, { text: errorMessage }, { quoted: message });
            }
        }
    }
};