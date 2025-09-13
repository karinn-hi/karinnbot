const os = require('os');
const fs = require('fs');
const path = require('path');

const startTime = Date.now();

function formatUptime(uptime) {
    const seconds = Math.floor((uptime / 1000) % 60);
    const minutes = Math.floor((uptime / (1000 * 60)) % 60);
    const hours = Math.floor((uptime / (1000 * 60 * 60)) % 24);
    const days = Math.floor(uptime / (1000 * 60 * 60 * 24));
    return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

module.exports = {
    name: '.estado',
    description: 'Muestra el estado del bot: tiempo activo, memoria, plataforma y comandos cargados.',
    run: async (sock, messageInfo, args) => {
        const botName = sock.user.name || 'BotKittie Dev';
        let sentLoadingMessage; // Declare sentLoadingMessage here

        try {
            // 1. Send typing indicator
            await sock.sendPresenceUpdate('composing', messageInfo.key.remoteJid);

            // 2. React to the original message with a processing emoji
            await sock.sendMessage(messageInfo.key.remoteJid, { react: { text: '⏳', key: messageInfo.key } });

            // Send initial loading message
            const loadingMessage = `╭─⬣「 *Cargando Estado...* 」⬣
│
├ ⏳ Por favor, espera un momento.
│
╰─⬣「 *${botName}* 」⬣`;
            sentLoadingMessage = await sock.sendMessage(messageInfo.key.remoteJid, { text: loadingMessage }, { quoted: messageInfo });

            const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';
            const creator = 'X/Karinn_icee';

            const uptime = formatUptime(Date.now() - startTime);
            const platform = os.platform();
            const memoryUsage = formatBytes(process.memoryUsage().rss);
            const freeMemory = formatBytes(os.freemem());
            const totalMemory = formatBytes(os.totalmem());

            const commandsPath = path.join(__dirname);
            const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
            const commandCount = commandFiles.length;

            const statusMessage = `╭─⬣「 *Estado del Bot* 」⬣
│
├ 🤖 *Nombre:* ${botName}
├ 📞 *JID:* ${botJid.split('@')[0]}
├ 👑 *Creador:* ${creator}
│
├─⬣「 *Runtime* 」⬣
│
├ ⏱️ *Tiempo Activo:* ${uptime}
├ 💻 *Plataforma:* ${platform}
├ 🧠 *Memoria Usada:* ${memoryUsage}
├ 💾 *Memoria Libre:* ${freeMemory}
├ 💽 *Memoria Total:* ${totalMemory}
│
├─⬣「 *Estadísticas* 」⬣
│
├ 📁 *Comandos Cargados:* ${commandCount}
│
╰─⬣「 *${botName}* 」⬣`;

            // Edit the loading message with the final status
            await sock.sendMessage(messageInfo.key.remoteJid, { text: statusMessage, edit: sentLoadingMessage.key });

            // 3. Change reaction to success emoji
            await sock.sendMessage(messageInfo.key.remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            logger.error({ err: error }, 'Error en el comando .estado:');
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* Ocurrió un error al obtener el estado.
│
╰─⬣「 *${botName}* 」⬣`;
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
