const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');
const { isOwner } = require('../middlewares/ownerOnly');

module.exports = {
    name: '.diagnose',
    description: 'Realiza un diagnóstico completo del bot y verifica su estado interno.',
    public: false, // Solo para dueños
    run: async (sock, messageInfo, args) => {
        const { remoteJid } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';
        let responseText = `╭─⬣「 🩺 *Diagnóstico Completo del Bot* 🩺 」⬣\n│\n`;
        let allGood = true;

        // 1. Verificar si el usuario es reconocido como dueño
        const userIsOwner = isOwner(messageInfo);
        if (userIsOwner) {
            responseText += `├ ✅ *Estado de Dueño:* Reconocido como dueño.\n`;
        } else {
            responseText += `├ ❌ *Estado de Dueño:* NO reconocido como dueño. Verifica tu número en .env.\n`;
            allGood = false;
        }

        // 2. Verificar accesibilidad de archivos clave
        const filesToCheck = [
            { name: 'activity.json', path: path.join(__dirname, '..', 'activity.json') },
            { name: 'new_members.json', path: path.join(__dirname, '..', 'new_members.json') },
            { name: 'bot_state.json', path: path.join(__dirname, '..', 'bot_state.json') },
            { name: 'warnings.json', path: path.join(__dirname, '..', 'warnings.json') },
            { name: 'chistes.json', path: path.join(__dirname, '..', 'chistes.json') },
            { name: 'config.js', path: path.join(__dirname, '..', 'config.js') },
            { name: '.env', path: path.join(__dirname, '..', '.env') },
        ];

        responseText += `├ 📁 *Archivos de Datos y Configuración:*\n`;
        for (const file of filesToCheck) {
            try {
                await fs.access(file.path);
                responseText += `│  ├ ✅ ${file.name}: Accesible.\n`;
            } catch (error) {
                responseText += `│  ├ ❌ ${file.name}: NO accesible o inexistente. (${error.code || error.message})\n`;
                allGood = false;
            }
        }

        // 3. Listar comandos detectados
        responseText += `├ 🚀 *Comandos Detectados:*\n`;
        const commandsPath = path.join(__dirname, '..', 'commands');
        try {
            const commandFiles = await fs.readdir(commandsPath);
            const jsCommandFiles = commandFiles.filter(file => file.endsWith('.js'));
            if (jsCommandFiles.length > 0) {
                jsCommandFiles.forEach(file => {
                    responseText += `│  ├ 📄 ${file}\n`;
                });
            } else {
                responseText += `│  ├ ⚠️ No se encontraron archivos de comandos (.js) en la carpeta commands/.\n`;
                allGood = false;
            }
        } catch (error) {
            responseText += `│  ├ ❌ Error al leer la carpeta commands/: (${error.message})\n`;
            allGood = false;
        }

        // 4. Mensaje final
        if (allGood) {
            responseText += `│\n├ ✨ *Conclusión:* El bot parece estar funcionando correctamente.\n`;
        } else {
            responseText += `│\n├ ⚠️ *Conclusión:* Se encontraron problemas. Revisa los detalles anteriores.\n`;
        }

        responseText += `│\n╰─⬣「 *${botName}* 」⬣`;

        await sock.sendMessage(remoteJid, { text: responseText }, { quoted: messageInfo });
    },
};