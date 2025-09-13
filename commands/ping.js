const os = require('os');

module.exports = {
    name: '.ping',
    description: 'Muestra la latencia, tiempo activo y más detalles técnicos del bot.',
    async run(sock, messageInfo, args) {
        const startTime = Date.now();
        const botName = sock.user.name || 'BotKittie Dev';
        const creator = 'X/Karinn_icee';

        // Uptime
        const uptimeSeconds = process.uptime();
        const days = Math.floor(uptimeSeconds / (3600 * 24));
        const hours = Math.floor((uptimeSeconds % (3600 * 24)) / 3600);
        const minutes = Math.floor((uptimeSeconds % 3600) / 60);
        const seconds = Math.floor(uptimeSeconds % 60);
        const uptimeFormatted = `${days > 0 ? `${days}d ` : ''}${hours}h ${minutes}m ${seconds}s`;

        // Node.js version
        const nodeVersion = process.version;

        // OS, CPU and Memory
        const platform = os.platform();
        const cpuModel = os.cpus()[0].model;
        const memoryUsage = `${(process.memoryUsage().rss / 1024 / 1024).toFixed(2)} MB`;
        
        // Mensaje temporal para calcular la latencia
        const tempMessage = `╭─⬣「 *⚙️ System Status ⚙️* 」⬣
│
├ 🛰️ *Latencia:* ...
│
╰─⬣「 *${botName}* 」⬣`;

        const sentMsg = await sock.sendMessage(messageInfo.key.remoteJid, { text: tempMessage }, { quoted: messageInfo });

        const latency = sentMsg.messageTimestamp - startTime;

        const finalMessage = `╭─⬣「 *⚙️ System Status ⚙️* 」⬣
│
├ 📊 *Estado:* Operativo
├ 🛰️ *Latencia:* ${latency} ms
├ ⏱️ *Tiempo Activo:* ${uptimeFormatted}
├ 💻 *Node.js:* ${nodeVersion}
├ 🤖 *Plataforma:* ${platform}
├ 🎛️ *CPU:* ${cpuModel}
├ 🧠 *Memoria:* ${memoryUsage}
├ 👑 *Creador:* ${creator}
│
╰─⬣「 *${botName}* 」⬣`;

        // Editar el mensaje enviado con la información final
        await sock.sendMessage(messageInfo.key.remoteJid, { text: finalMessage, edit: sentMsg.key });
    }
};
