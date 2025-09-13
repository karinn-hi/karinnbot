const activityManager = require('../lib/activityManager');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');

const COOLDOWN_SECONDS = 10;
const cooldowns = new Map();

module.exports = {
    name: '.transferir',
    public: true,
    description: 'Transfiere puntos a otro usuario.',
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
                return; // Silencioso para no spamear
            }
        }

        try {
            const receiverId = message.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
            const amountArg = args.find(arg => !arg.startsWith('@')); // Encuentra el argumento que no es una mención
            
            // --- Input Validation ---
            if (!receiverId || !amountArg) {
                return sock.sendMessage(groupId, { text: 'Formato incorrecto. Usa: `.transferir @usuario <cantidad>`' }, { quoted: message });
            }

            if (senderId === receiverId) {
                return sock.sendMessage(groupId, { text: 'No puedes transferirte puntos a ti mismo.' }, { quoted: message });
            }

            const amount = parseInt(amountArg, 10);
            if (isNaN(amount) || amount <= 0) {
                return sock.sendMessage(groupId, { text: 'La cantidad a transferir debe ser un número positivo.' }, { quoted: message });
            }

            const senderPoints = activityManager.getPoints(groupId, senderId);
            if (senderPoints < amount) {
                return sock.sendMessage(groupId, { text: `No tienes suficientes puntos para realizar esa transferencia. Saldo actual: ${senderPoints} puntos.` }, { quoted: message });
            }

            // --- Transaction ---
            activityManager.removePoints(groupId, senderId, amount);
            activityManager.addPoints(groupId, receiverId, amount);
            
            cooldowns.set(senderId, Date.now());

            // --- Confirmation Message ---
            const senderTag = `@${senderId.split('@')[0]}`;
            const receiverTag = `@${receiverId.split('@')[0]}`;
            const responseText = `╭─⬣「 💸 Transferencia Exitosa 💸 」⬣
│
├ 📤 *De:* ${senderTag}
├ 📥 *Para:* ${receiverTag}
├ 💰 *Cantidad:* ${amount} Puntos
│
╰─⬣「 *${botName}* 」⬣`;

            await sock.sendMessage(groupId, { text: responseText, mentions: [senderId, receiverId] }, { quoted: message });

        } catch (error) {
            logger.error('Error en el comando .transferir:', error);
            await sock.sendMessage(groupId, { text: 'Ocurrió un error al realizar la transferencia.' }, { quoted: message });
        }
    }
};