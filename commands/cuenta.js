const activityManager = require('../lib/activityManager');
const { BOT_NAME } = require('../config/config');
const logger = require('../utils/logger');

const COOLDOWN_SECONDS = 60;
const cooldowns = new Map();

module.exports = {
    name: '.cuenta',
    public: true,
    description: 'Consulta tu saldo de puntos con una animación.',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const senderId = message.key.participant;
        const botName = BOT_NAME || 'Bot';

        if (!groupId.endsWith('@g.us')) {
            return sock.sendMessage(groupId, { text: 'Este comando solo funciona en grupos.' }, { quoted: message });
        }

        // --- Cooldown Check ---
        if (cooldowns.has(senderId)) {
            const lastUsed = cooldowns.get(senderId);
            const now = Date.now();
            const timeDiff = now - lastUsed;
            const cooldownMs = COOLDOWN_SECONDS * 1000;

            if (timeDiff < cooldownMs) {
                const timeLeft = Math.ceil((cooldownMs - timeDiff) / 1000);
                const cooldownMessage = `╭─⬣「 ⏳ Cooldown Activo ⏳ 」⬣
│
├ ⏱️ *Comando:* .cuenta
├ 💬 *Mensaje:* Por favor, espera un momento.
├ 🕒 *Tiempo Restante:* ${timeLeft} segundos
│
╰─⬣「 *${botName}* 」⬣`;
                return sock.sendMessage(groupId, { text: cooldownMessage }, { quoted: message });
            }
        }

        let sentMessage;
        try {
            // Set cooldown after validation
            cooldowns.set(senderId, Date.now());

            const userTag = `@${senderId.split('@')[0]}`;

            // --- Step 1: Initial Message ---
            const initialMessage = `╭─⬣「 🏦 Banco Central 🏦 」⬣
│
├ 💬 *Estado:* Conectando...
├  progressBar: [░░░░░░░░░░]
│
╰─⬣「 *${botName}* 」⬣`;
            sentMessage = await sock.sendMessage(groupId, { text: initialMessage });

            // --- Step 2: Wait and Edit ---
            await new Promise(resolve => setTimeout(resolve, 2000));
            const authenticatingMessage = `╭─⬣「 🏦 Banco Central 🏦 」⬣
│
├ 💬 *Estado:* Autenticando identidad...
├ progressBar: [█████░░░░░]
│
╰─⬣「 *${botName}* 」⬣`;
            await sock.sendMessage(groupId, { text: authenticatingMessage, edit: sentMessage.key });

            // --- Step 3: Wait and Final Edit ---
            await new Promise(resolve => setTimeout(resolve, 2000));
            const points = activityManager.getPoints(groupId, senderId);
            const finalMessage = `╭─⬣「 💳 Cuenta de ${userTag} 💳 」⬣
│
├ 👤 *Titular:* ${userTag}
├ 💰 *Saldo Actual:* ${points} Puntos
│
╰─⬣「 *${botName}* 」⬣`;
            await sock.sendMessage(groupId, { text: finalMessage, edit: sentMessage.key, mentions: [senderId] });

        } catch (error) {
            logger.error('Error en el comando .cuenta:', error);
            const errorMessage = 'No se pudo contactar con el banco. Inténtalo de nuevo más tarde.';
            if (sentMessage) {
                await sock.sendMessage(groupId, { text: errorMessage, edit: sentMessage.key });
            } else {
                await sock.sendMessage(groupId, { text: errorMessage }, { quoted: message });
            }
        }
    }
};