const fs = require('fs');
const path = require('path');

const userSpamData = new Map();
const SPAM_THRESHOLD = 5; // 5 mensajes
const SPAM_TIMEFRAME = 10000; // en 10 segundos
const CLOSE_DURATION = 20000; // 20 segundos

const botStatePath = path.join(__dirname, '..', 'bot_state.json');

// Función para leer el estado del bot (copia de autoclose.js)
const readBotState = () => {
    if (!fs.existsSync(botStatePath)) {
        return { disabledAutoCloseGroups: [] };
    }
    try {
        const state = fs.readFileSync(botStatePath);
        const parsedState = JSON.parse(state);
        if (!parsedState.disabledAutoCloseGroups) {
            parsedState.disabledAutoCloseGroups = [];
        }
        return parsedState;
    } catch (error) {
        console.error('Error reading bot_state.json in antiSpam:', error);
        return { disabledAutoCloseGroups: [] };
    }
};

async function checkAntiSpam(sock, messageInfo) {
    const { remoteJid, participant } = messageInfo.key;
    const botName = sock.user.name || 'BotKittie Dev';

    // Ignorar mensajes que no son de grupo o no tienen participante
    if (!remoteJid.endsWith('@g.us') || !participant) {
        return false;
    }

    // Verificar si el anti-spam está deshabilitado para este grupo
    const botState = readBotState();
    if (botState.disabledAutoCloseGroups.includes(remoteJid)) {
        return false; // Anti-spam deshabilitado para este grupo, no hacer nada
    }

    const now = Date.now();
    if (userSpamData.has(participant)) {
        const userData = userSpamData.get(participant);
        const timeDiff = now - userData.lastMessageTime;

        if (timeDiff < SPAM_TIMEFRAME) {
            userData.count++;
            if (userData.count > SPAM_THRESHOLD) {
                // Resetear para no spamear el cierre
                userData.count = 1;
                userData.lastMessageTime = now;

                try {
                    const sentMessageInfo = await sock.sendMessage(remoteJid, {
                        text: `╭─⬣「 🚨 SPAM DETECTADO 🚨 」⬣\n│\n├ 💬 *Acción:* Cerrando el grupo por 20 segundos.\n│\n╰─⬣「 *${botName}* 」⬣`
                    });

                    const retryOperation = async (operation, maxRetries = 3, delay = 1000) => {
                        for (let i = 0; i < maxRetries; i++) {
                            try {
                                return await operation();
                            } catch (err) {
                                if (err.data === 429 && i < maxRetries - 1) { // 429 is rate-overlimit
                                    console.warn(`Rate limit hit, retrying in ${delay / 1000}s... (Attempt ${i + 1}/${maxRetries})`);
                                    await new Promise(resolve => setTimeout(resolve, delay));
                                    delay *= 2; // Exponential backoff
                                } else {
                                    throw err;
                                }
                            }
                        }
                    };

                    await retryOperation(() => sock.groupSettingUpdate(remoteJid, 'announcement'));

                    setTimeout(async () => {
                        try {
                            await retryOperation(() => sock.groupSettingUpdate(remoteJid, 'not_announcement'));
                            // Edit the original message
                            await sock.sendMessage(remoteJid, {
                                text: `╭─⬣「 ✅ *Grupo Abierto* ✅ 」⬣\n│\n├ 💬 *Estado:* El grupo ha sido reabierto.\n│\n╰─⬣「 *${botName}* 」⬣`,
                                edit: sentMessageInfo.key // Use the key of the original message
                            });
                        } catch (error) {
                            console.error('Error al reabrir grupo por spam (con reintento):', error);
                            await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No pude reabrir el grupo. Asegúrate de que soy admin.\n│\n╰─⬣「 *${botName}* 」⬣` });
                        }
                    }, CLOSE_DURATION);
                } catch (error) {
                    console.error('Error al cerrar grupo por spam (con reintento):', error);
                    await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No pude cerrar el grupo. Asegúrate de que soy admin.\n│\n╰─⬣「 *${botName}* 」⬣` });
                }
                return true; // Spam detectado
            }
        } else {
            userData.count = 1;
            userData.lastMessageTime = now;
        }
    } else {
        userSpamData.set(participant, {
            count: 1,
            lastMessageTime: now,
        });
    }
    return false;
}

module.exports = { checkAntiSpam };
