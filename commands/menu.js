const fs = require('fs');
const path = require('path');

module.exports = {
    name: '.menu',
    description: 'Muestra todos los comandos disponibles del bot con su descripción.',
    run: async (sock, messageInfo, args) => {
        const botName = sock.user.name || 'BotKittie Dev';
        let sentLoadingMessage; // Declare sentLoadingMessage here

        try {
            // 1. Send typing indicator
            await sock.sendPresenceUpdate('composing', messageInfo.key.remoteJid);

            // 2. React to the original message with a processing emoji
            await sock.sendMessage(messageInfo.key.remoteJid, { react: { text: '⏳', key: messageInfo.key } });

            // Send initial loading message
            const loadingMessage = `╭─⬣「 *Cargando Menú...* 」⬣\n│\n├ ⏳ Por favor, espera un momento.\n│\n╰─⬣「 *${botName}* 」⬣`;
            sentLoadingMessage = await sock.sendMessage(messageInfo.key.remoteJid, { text: loadingMessage }, { quoted: messageInfo });

            const creator = 'X/Karinn_icee';
            const prefix = '.';

            const commandsPath = path.join(__dirname);
            const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

            // Filtrar comandos que no quieres mostrar o agruparlos
            const generalCommands = commandFiles
                .map(file => {
                    const command = require(path.join(commandsPath, file));
                    if (command.name && command.description && command.name !== '.menu') {
                        return `├ › *${command.name}*\n│   └─ _${command.description}_`;
                    }
                    return null;
                })
                .filter(Boolean)
                .join('\n│\n');

            const menuMessage = `╭─⬣「 *Menú de Comandos* 」⬣\n│\n├ 🤖 *Bot:* ${botName}\n├ 👑 *Creador:* ${creator}\n├ 🔧 *Prefijo:* ${prefix}\n│\n├─⬣「 *Comandos Disponibles* 」⬣\n│\n${generalCommands}\n│\n\n╰─⬣「 *${botName}* 」⬣`;

            // Edit the loading message with the final menu
            await sock.sendMessage(messageInfo.key.remoteJid, { text: menuMessage, edit: sentLoadingMessage.key });

            // 3. Change reaction to success emoji
            await sock.sendMessage(messageInfo.key.remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            console.error('Error en el comando .menu:', error);
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Ocurrió un problema al generar el menú.\n│\n╰─⬣「 *${botName}* 」⬣`;
            // Ensure sentLoadingMessage is defined before trying to edit
            if (sentLoadingMessage) {
                await sock.sendMessage(messageInfo.key.remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
            } else {
                await sock.sendMessage(messageInfo.key.remoteJid, { text: errorMessage }, { quoted: messageInfo });
            }
            // Change reaction to error emoji
            await sock.sendMessage(messageInfo.key.remoteJid, { react: { text: '❌', key: messageInfo.key } });
        } finally {
            // Always set presence back to available
            await sock.sendPresenceUpdate('available', messageInfo.key.remoteJid);
        }
    }
};