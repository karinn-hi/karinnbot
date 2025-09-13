const fs = require('fs').promises;
const path = require('path');
const activityManager = require('../lib/activityManager');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');

const DAILY_CLAIMS_PATH = path.join(__dirname, '..', 'daily_claims.json');
const DAILY_REWARD = 150;
const COOLDOWN_HOURS = 24;

module.exports = {
    name: '.daily',
    public: true,
    description: `Reclama una recompensa de ${DAILY_REWARD} puntos cada ${COOLDOWN_HOURS} horas.`,
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const senderId = message.key.participant;
        const botName = BOT_NAME || 'Bot';

        if (!groupId.endsWith('@g.us')) {
            return sock.sendMessage(groupId, { text: 'Este comando solo funciona en grupos.' }, { quoted: message });
        }

        try {
            let claimsData = {};
            try {
                const data = await fs.readFile(DAILY_CLAIMS_PATH, 'utf8');
                claimsData = JSON.parse(data);
            } catch (error) {
                if (error.code !== 'ENOENT') throw error;
                // El archivo no existe, se creará al final.
            }

            const lastClaim = claimsData[senderId];
            const now = Date.now();
            const cooldownMs = COOLDOWN_HOURS * 60 * 60 * 1000;

            if (lastClaim && (now - lastClaim < cooldownMs)) {
                const timeLeft = cooldownMs - (now - lastClaim);
                const hoursLeft = Math.floor(timeLeft / (1000 * 60 * 60));
                const minutesLeft = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));

                const cooldownMessage = `╭─⬣「 ⏳ Recompensa Diaria ⏳ 」⬣
│
├ 💬 *Mensaje:* Ya reclamaste tu recompensa.
├ 🕒 *Tiempo Restante:* ${hoursLeft}h ${minutesLeft}m
│
╰─⬣「 *${botName}* 」⬣`;
                return sock.sendMessage(groupId, { text: cooldownMessage }, { quoted: message });
            }

            // Otorgar la recompensa
            activityManager.addPoints(groupId, senderId, DAILY_REWARD);

            // Actualizar el registro de reclamo
            claimsData[senderId] = now;
            await fs.writeFile(DAILY_CLAIMS_PATH, JSON.stringify(claimsData, null, 2));

            const successMessage = `╭─⬣「 🎉 Recompensa Reclamada 🎉 」⬣
│
├ 👤 *Usuario:* @${senderId.split('@')[0]}
├ 💰 *Recompensa:* *${DAILY_REWARD} Puntos*
│
╰─⬣「 *${botName}* 」⬣`;

            await sock.sendMessage(groupId, { text: successMessage, mentions: [senderId] }, { quoted: message });

        } catch (error) {
            logger.error('Error en el comando .daily:', error);
            await sock.sendMessage(groupId, { text: 'Ocurrió un error al reclamar la recompensa diaria.' }, { quoted: message });
        }
    }
};