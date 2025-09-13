const fs = require('fs');
const path = require('path');

// Ruta al archivo de estado
const botStatePath = path.join(__dirname, '..', 'bot_state.json');

// Función para leer el estado del bot
const readBotState = () => {
    if (!fs.existsSync(botStatePath)) {
        return { disabledAutoCloseGroups: [] }; // Inicializar con la nueva propiedad
    }
    try {
        const state = fs.readFileSync(botStatePath);
        const parsedState = JSON.parse(state);
        // Asegurarse de que la propiedad exista
        if (!parsedState.disabledAutoCloseGroups) {
            parsedState.disabledAutoCloseGroups = [];
        }
        return parsedState;
    } catch (error) {
        console.error('Error reading bot_state.json:', error);
        return { disabledAutoCloseGroups: [] };
    }
};

// Función para escribir en el estado del bot
const writeBotState = (state) => {
    fs.writeFileSync(botStatePath, JSON.stringify(state, null, 2));
};

module.exports = {
    name: '.autoclose',
    description: 'Deshabilita/habilita el cierre automático por spam para este grupo.',
    run: async (sock, messageInfo, args) => {
        const { remoteJid, participant } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';

        try {
            await sock.sendPresenceUpdate('composing', remoteJid);
            await sock.sendMessage(remoteJid, { react: { text: '⏳', key: messageInfo.key } });

            if (!remoteJid.endsWith('@g.us')) {
                await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Este comando solo funciona en grupos.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            const groupMetadata = await sock.groupMetadata(remoteJid);
            const admins = groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id);
            const isAdmin = admins.includes(participant);

            if (!isAdmin) {
                await sock.sendMessage(remoteJid, { text: `╭─⬣「 *Acceso Denegado* 」⬣\n│\n├ 🔒 *Razón:* Este comando es solo\n│          para administradores.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            const botState = readBotState();
            const isDisabled = botState.disabledAutoCloseGroups.includes(remoteJid);

            if (isDisabled) {
                // Habilitar (quitar de la lista de deshabilitados)
                botState.disabledAutoCloseGroups = botState.disabledAutoCloseGroups.filter(id => id !== remoteJid);
                writeBotState(botState);
                await sock.sendMessage(remoteJid, { text: `╭─⬣「 ✅ *Anti-Spam Habilitado* 」⬣\n│\n├ 💬 *Estado:* El cierre automático por spam está ahora *habilitado* para este grupo.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
            } else {
                // Deshabilitar (añadir a la lista de deshabilitados)
                botState.disabledAutoCloseGroups.push(remoteJid);
                writeBotState(botState);
                await sock.sendMessage(remoteJid, { text: `╭─⬣「 🚫 *Anti-Spam Deshabilitado* 」⬣\n│\n├ 💬 *Estado:* El cierre automático por spam está ahora *deshabilitado* para este grupo.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
            }

            await sock.sendMessage(remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            console.error('Error en el comando .autoclose:', error);
            await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Ocurrió un error al configurar el anti-spam.\n│          Asegúrate de que el bot sea administrador.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
            await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
        } finally {
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    },
};