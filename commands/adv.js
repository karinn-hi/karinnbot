const fs = require('fs').promises;
const path = require('path');

const warningsPath = path.join(__dirname, '..', 'warnings.json');

// Función para leer las advertencias
const readWarnings = async () => {
    try {
        const data = await fs.readFile(warningsPath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return {}; // Si el archivo no existe o hay un error, retorna un objeto vacío
    }
};

// Función para escribir las advertencias
const writeWarnings = async (data) => {
    await fs.writeFile(warningsPath, JSON.stringify(data, null, 2));
};

module.exports = {
    name: '.adv',
    description: 'Advierte a un usuario; 3 advertencias resultan en expulsión. Solo para admins.',
    run: async (sock, messageInfo, args) => {
        const { remoteJid, participant } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';

        try {
            const groupMetadata = await sock.groupMetadata(remoteJid);
            const admins = groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id);
            const isAdmin = admins.includes(participant);

            if (!isAdmin) {
                return sock.sendMessage(remoteJid, { text: `╭─⬣「 *Acceso Denegado* 」⬣
│
├ 🔒 *Razón:* Este comando es solo para administradores.
│
╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
            }

            const userToWarnId = messageInfo.message.extendedTextMessage?.contextInfo?.participant;

            if (!userToWarnId) {
                return sock.sendMessage(remoteJid, { text: `╭─⬣「 *Uso Incorrecto* 」⬣
│
├ 💡 *Acción:* Responde al mensaje del usuario a advertir.
│
╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
            }

            const warnings = await readWarnings();
            const groupId = remoteJid;
            const userId = userToWarnId;
            const userName = userId.split('@')[0];

            if (!warnings[groupId]) warnings[groupId] = {};
            if (!warnings[groupId][userId]) warnings[groupId][userId] = 0;

            warnings[groupId][userId]++;
            const userWarnings = warnings[groupId][userId];

            await writeWarnings(warnings);

            let responseMessage = '';

            if (userWarnings >= 3) {
                responseMessage = `╭─⬣「 *🚫 Usuario Expulsado 🚫* 」⬣
│
├ 👤 *Usuario:* @${userName}
├ 🔢 *Advertencias:* 3/3
├ 💥 *Acción:* Eliminado del grupo.
│
╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: responseMessage, mentions: [userId] });
                await sock.groupParticipantsUpdate(remoteJid, [userId], 'remove');
                warnings[groupId][userId] = 0; // Resetear advertencias
                await writeWarnings(warnings);
            } else {
                responseMessage = `╭─⬣「 *⚠️ Advertencia ${userWarnings}/3 ⚠️* 」⬣
│
├ 👤 *Usuario:* @${userName}
├ ❗ *Aviso:* Al llegar a 3 advertencias, serás expulsado.
│
╰─⬣「 *${botName}* 」⬣`;
                await sock.sendMessage(remoteJid, { text: responseMessage, mentions: [userId] });
            }

        } catch (error) {
            console.error('Error en el comando .adv:', error);
            sock.sendMessage(remoteJid, { text: `╭─⬣「 *❌ Error ❌* 」⬣
│
├ 💬 *Mensaje:* Ocurrió un error al procesar la advertencia.
│
╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
        }
    },
};