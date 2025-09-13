const activityManager = require('../lib/activityManager');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');

// --- Configuración del Juego ---
const COOLDOWN_SECONDS = 10;
const cooldowns = new Map();

// Emojis de los rodillos. Repetir un emoji aumenta su probabilidad.
const REELS = [
    '🍒', '🍒', '🍒', '🍒', '🍒', // 5x
    '💰', '💰', '💰', '💰',     // 4x
    '7️⃣', '7️⃣', '7️⃣',         // 3x
    '💎', '💎',                 // 2x
    '💔'                      // 1x (Símbolo de pérdida instantánea)
];

// Tabla de pagos (multiplicador de la apuesta)
const PAYOUTS = {
    '💎💎💎': 50,
    '💰💰💰': 20,
    '7️⃣7️⃣7️⃣': 10,
    '🍒🍒🍒': 5,
};

// --- Funciones de Ayuda ---
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
const getRandomReel = () => REELS[Math.floor(Math.random() * REELS.length)];

module.exports = {
    name: '.slots',
    public: true,
    description: 'Juega a la máquina tragaperras. ¡Prueba tu suerte!',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const senderId = message.key.participant;
        const botName = BOT_NAME || 'Bot';

        if (!groupId.endsWith('@g.us')) {
            return sock.sendMessage(groupId, { text: 'Este comando solo funciona en grupos.' }, { quoted: message });
        }

        // --- Cooldown ---
        if (cooldowns.has(senderId)) {
            if (Date.now() - cooldowns.get(senderId) < COOLDOWN_SECONDS * 1000) {
                return; // Cooldown silencioso
            }
        }

        let sentMessage;
        try {
            // --- Validación de Apuesta ---
            const betArg = args[0];
            const currentPoints = activityManager.getPoints(groupId, senderId);
            let betAmount;

            if (!betArg) return sock.sendMessage(groupId, { text: 'Usa: `.slots <cantidad>` o `.slots all`' }, { quoted: message });
            if (betArg.toLowerCase() === 'all') betAmount = currentPoints;
            else betAmount = parseInt(betArg, 10);

            if (isNaN(betAmount) || betAmount <= 0) return sock.sendMessage(groupId, { text: 'La apuesta debe ser un número positivo.' }, { quoted: message });
            if (currentPoints < betAmount) return sock.sendMessage(groupId, { text: `No tienes suficientes puntos. Saldo: ${currentPoints}` }, { quoted: message });

            cooldowns.set(senderId, Date.now());

            // --- Animación ---
            const userTag = `@${senderId.split('@')[0]}`;
            let initialMessageText = `╭─⬣「 🎰 Slots 🎰 」⬣
│
├ 👤 *Jugador:* ${userTag}
├ 💸 *Apuesta:* ${betAmount} Puntos
├ 릴: [ 🎰 | 🎰 | 🎰 ]
│
╰─⬣「 *${botName}* 」⬣`;
            sentMessage = await sock.sendMessage(groupId, { text: initialMessageText, mentions: [senderId] });

            const animationFrames = 5;
            for (let i = 0; i < animationFrames; i++) {
                await sleep(500);
                const frameReels = `[ ${getRandomReel()} | ${getRandomReel()} | ${getRandomReel()} ]`;
                const frameText = `╭─⬣「 🎰 Slots 🎰 」⬣
│
├ 👤 *Jugador:* ${userTag}
├ 💸 *Apuesta:* ${betAmount} Puntos
├ 릴: ${frameReels}
│
╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(groupId, { text: frameText, edit: sentMessage.key, mentions: [senderId] });
            }

            // --- Resultado Final ---
            const finalReels = [getRandomReel(), getRandomReel(), getRandomReel()];
            const r = finalReels; // alias
            let winAmount = 0;
            let resultText = "¡Mala suerte!";

            // Comprobar 3 iguales
            if (r[0] === r[1] && r[1] === r[2]) {
                const key = `${r[0]}${r[1]}${r[2]}`;
                if (PAYOUTS[key]) {
                    winAmount = betAmount * PAYOUTS[key];
                    resultText = "¡¡¡JACKPOT!!! 잭팟";
                }
            } 
            // Comprobar 2 iguales
            else if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) {
                 // Devolver la mitad de la apuesta si hay dos iguales (excepto el de pérdida)
                const nonLosingReels = r.filter(reel => reel !== '💔');
                if (nonLosingReels.length >= 2 && (nonLosingReels[0] === nonLosingReels[1] || (nonLosingReels.length === 3 && (nonLosingReels[0] === nonLosingReels[2] || nonLosingReels[1] === nonLosingReels[2])))) {
                    winAmount = Math.ceil(betAmount / 2);
                    resultText = "¡Casi! Recuperas la mitad.";
                }
            }

            // Si hay un 💔, pierdes todo
            if (r.includes('💔')) {
                winAmount = 0;
                resultText = "¡Oh no! Mala suerte.";
            }

            const netChange = winAmount - betAmount;
            const newBalance = currentPoints + netChange;

            if (netChange > 0) activityManager.addPoints(groupId, senderId, netChange);
            else if (netChange < 0) activityManager.removePoints(groupId, senderId, Math.abs(netChange));

            const finalMessageText = `╭─⬣「 🎰 Slots 🎰 」⬣
│
├ 👤 *Jugador:* ${userTag}
├ 💸 *Apuesta:* ${betAmount} Puntos
├ 릴: [ ${r[0]} | ${r[1]} | ${r[2]} ]
│
├─⬣
│
├ 🏆 *Resultado:* ${resultText}
├ 💰 *Ganancia/Pérdida:* ${netChange > 0 ? '+' : ''}${netChange} Puntos
├ 💳 *Nuevo Saldo:* ${newBalance} Puntos
│
╰─⬣「 *${botName}* 」⬣`;

            await sock.sendMessage(groupId, { text: finalMessageText, edit: sentMessage.key, mentions: [senderId] });

        } catch (error) {
            logger.error('Error en el comando .slots:', error);
            await sock.sendMessage(groupId, { text: 'Ocurrió un error al jugar a los slots.' }, { quoted: message });
        }
    }
};