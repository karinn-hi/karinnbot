const fs = require('fs').promises;
const path = require('path');

const welcomeConfigPath = path.join(__dirname, '..', 'welcome_config.json');

// Función para leer la configuración de bienvenida
const readWelcomeConfig = async () => {
    try {
        const data = await fs.readFile(welcomeConfigPath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return {}; // Si el archivo no existe o hay un error, retorna un objeto vacío
    }
};

// Función para escribir la configuración de bienvenida
const writeWelcomeConfig = async (data) => {
    await fs.writeFile(welcomeConfigPath, JSON.stringify(data, null, 2));
};

module.exports = {
    name: '.bienvenida',
    description: 'Activa/desactiva el mensaje de bienvenida para nuevos miembros.',
    run: async (sock, messageInfo, args) => {
        const { remoteJid, participant } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';
        let sentLoadingMessage; // Para poder editar el mensaje de carga

        try {
            // 1. Enviar indicador de presencia (escribiendo)
            await sock.sendPresenceUpdate('composing', remoteJid);

            // 2. Reaccionar al mensaje original con un emoji de procesamiento
            await sock.sendMessage(remoteJid, { react: { text: '⏳', key: messageInfo.key } });

            // Enviar mensaje inicial de carga
            const loadingMessage = `╭─⬣「 *Configurando Bienvenida...* 」⬣\n│\n├ ⏳ Por favor, espera un momento.\n│\n╰─⬣「 *${botName}* 」⬣`;
            sentLoadingMessage = await sock.sendMessage(remoteJid, { text: loadingMessage }, { quoted: messageInfo });

            // Verificar si es un grupo
            if (!remoteJid.endsWith('@g.us')) {
                const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Este comando solo funciona en grupos.\n│\n╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            // Verificar si el que ejecuta el comando es admin
            const groupMetadata = await sock.groupMetadata(remoteJid);
            const admins = groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id);
            const isAdmin = admins.includes(participant);

            if (!isAdmin) {
                const adminOnlyMessage = `╭─⬣「 *Acceso Denegado* 」⬣\n│\n├ 🔒 *Razón:* Este comando es solo para administradores.\n│\n╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: adminOnlyMessage, edit: sentLoadingMessage.key });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            let welcomeConfig = await readWelcomeConfig();
            const groupId = remoteJid;

            if (welcomeConfig[groupId]) {
                delete welcomeConfig[groupId];
                await writeWelcomeConfig(welcomeConfig);
                const successMessage = `╭─⬣「 🔔 *Bienvenida Desactivada* 🔔 」⬣\n│\n├ 💬 *Estado:* El mensaje de bienvenida ha sido desactivado para este grupo.\n│\n╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: successMessage, edit: sentLoadingMessage.key });
            } else {
                welcomeConfig[groupId] = true;
                await writeWelcomeConfig(welcomeConfig);
                const successMessage = `╭─⬣「 🎉 *Bienvenida Activada* 🎉 」⬣\n│\n├ 💬 *Estado:* El mensaje de bienvenida ha sido activado para este grupo.\n│\n╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: successMessage, edit: sentLoadingMessage.key });
            }

            await sock.sendMessage(remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            console.error('Error en el comando .bienvenida:', error);
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Ocurrió un error al configurar la bienvenida.\n│\n╰─⬣「 *${botName}* 」⬣`;
            if (sentLoadingMessage) {
                await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
            } else {
                await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: messageInfo });
            }
            await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
        } finally {
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    }
};