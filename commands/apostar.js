const activityManager = require('../lib/activityManager');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');

const COOLDOWN_SECONDS = 5;
const cooldowns = new Map();

module.exports = {
    name: '.apostar',
    public: true,
    description: 'Apuesta tus puntos en un lanzamiento de moneda 50/50.',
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
            if (now - lastUsed < COOLDOWN_SECONDS * 1000) {
                return; // No enviar mensaje en cooldown para evitar spam
            }
        }

        try {
            const betArg = args[0];
            const currentPoints = activityManager.getPoints(groupId, senderId);
            let betAmount;

            // --- Input Validation ---
            if (!betArg) {
                return sock.sendMessage(groupId, { text: 'Debes especificar una cantidad para apostar. Ej: `.apostar 100` o `.apostar all`' }, { quoted: message });
            }

            if (betArg.toLowerCase() === 'all') {
                betAmount = currentPoints;
            } else {
                betAmount = parseInt(betArg, 10);
            }

            if (isNaN(betAmount) || betAmount <= 0) {
                return sock.sendMessage(groupId, { text: 'La cantidad a apostar debe ser un número positivo.' }, { quoted: message });
            }

            if (currentPoints < betAmount) {
                return sock.sendMessage(groupId, { text: `No tienes suficientes puntos para apostar esa cantidad. Tienes ${currentPoints} puntos.` }, { quoted: message });
            }
            
            // Set cooldown after validation
            cooldowns.set(senderId, Date.now());

            // --- Game Logic ---
            const win = Math.random() < 0.5;
            const userTag = `@${senderId.split('@')[0]}`;
            let resultMessage;

            if (win) {
                activityManager.addPoints(groupId, senderId, betAmount);
                const newBalance = currentPoints + betAmount;
                resultMessage = `╭─⬣「 🎉 ¡Ganaste! 🎉 」⬣
│
├ 👤 *Jugador:* ${userTag}
├ 💸 *Apuesta:* ${betAmount} Puntos
├ ✅ *Resultado:* +${betAmount} Puntos
├ 💳 *Nuevo Saldo:* ${newBalance} Puntos
│
╰─⬣「 *${botName}* 」⬣`;
            } else {
                activityManager.removePoints(groupId, senderId, betAmount);
                const newBalance = currentPoints - betAmount;
                resultMessage = `╭─⬣「 😭 ¡Perdiste! 😭 」⬣
│
├ 👤 *Jugador:* ${userTag}
├ 💸 *Apuesta:* ${betAmount} Puntos
├ ❌ *Resultado:* -${betAmount} Puntos
├ 💳 *Nuevo Saldo:* ${newBalance} Puntos
│
╰─⬣「 *${botName}* 」⬣`;
            }

            await sock.sendMessage(groupId, { text: resultMessage, mentions: [senderId] }, { quoted: message });

        } catch (error) {
            logger.error('Error en el comando .apostar:', error);
            await sock.sendMessage(groupId, { text: 'Ocurrió un error al procesar tu apuesta.' }, { quoted: message });
        }
    }
};