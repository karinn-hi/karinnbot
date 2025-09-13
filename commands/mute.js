const muteManager = require('../lib/muteManager');
const logger = require('../utils/logger');

module.exports = {
    name: '.mute',
    description: 'Mutea a un usuario por un tiempo determinado (1 a 10 minutos). Solo para administradores.',
    isOwner: true, // O isGroupAdmin: true, si quieres que los admins del grupo puedan usarlo
    run: async (sock, messageInfo, args) => {
        const { remoteJid } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';

        try {
            await sock.sendPresenceUpdate('composing', remoteJid);
            await sock.sendMessage(remoteJid, { react: { text: '⏳', key: messageInfo.key } });

            if (!remoteJid.endsWith('@g.us')) {
                await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Este comando solo funciona en grupos.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            const mentionedJid = messageInfo.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
            const duration = parseFloat(args[1]); // La duración es el segundo argumento

            if (!mentionedJid || isNaN(duration) || duration < 1 || duration > 10) {
                await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Uso Incorrecto ❌ 」⬣\n│\n├ 💬 *Uso:* .mute @<menciona_al_usuario> <duración_en_minutos> (1.0 - 10.0 minutos, se aceptan decimales).\n│          *Asegúrate de mencionar al usuario correctamente (seleccionándolo de la lista de contactos).*\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
                return;
            }

            const targetJid = mentionedJid;
            const targetUserName = targetJid.split('@')[0];

            muteManager.muteUser(targetJid, duration, remoteJid);

            await sock.sendMessage(remoteJid, { text: `╭─⬣「 ✅ Usuario Muteado ✅ 」⬣\n│\n├ 💬 *Mensaje:* @${targetUserName} ha sido muteado por ${duration} minuto(s).\n│          Sus mensajes serán eliminados automáticamente.\n│\n╰─⬣「 *${botName}* 」⬣`, mentions: [targetJid] }, { quoted: messageInfo });
            await sock.sendMessage(remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            logger.error({ err: error }, 'Error en el comando .mute:');
            await sock.sendMessage(remoteJid, { text: `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Ocurrió un error al intentar mutear al usuario.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
            await sock.sendMessage(remoteJid, { react: { text: '❌', key: messageInfo.key } });
        } finally {
            await sock.sendPresenceUpdate('available', remoteJid);
        }
    }
};