const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

// Función para obtener la fecha actual en formato YYYY-MM-DD para Argentina
const getArgentinaDate = () => {
    const now = new Date();
    const year = now.toLocaleString('en-US', { year: 'numeric', timeZone: 'America/Argentina/Buenos_Aires' });
    const month = now.toLocaleString('en-US', { month: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' });
    const day = now.toLocaleString('en-US', { day: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' });
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
};

module.exports = {
    name: '.nuevos',
    description: 'Muestra los nuevos miembros que se unieron al grupo hoy.',
    public: true, // Opcional: ponlo en false si solo los admins pueden verlo
    run: async (sock, messageInfo, args) => {
        const { remoteJid } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';

        if (!remoteJid.endsWith('@g.us')) {
            await sock.sendMessage(remoteJid, { text: 'Este comando solo funciona en grupos.' }, { quoted: messageInfo });
            return;
        }

        const newMembersPath = path.join(__dirname, '..', 'new_members.json');

        try {
            await fs.access(newMembersPath);
        } catch (error) {
            await sock.sendMessage(remoteJid, { text: `╭─⬣「 📢 Aviso 」⬣\n│\n├ 💬 *Mensaje:* Aún no hay registros de nuevos miembros.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
            return;
        }

        try {
            const newMembersData = JSON.parse(await fs.readFile(newMembersPath, 'utf8'));
            const groupData = newMembersData[remoteJid];
            const today = getArgentinaDate();

            if (!groupData || groupData.date !== today || groupData.members.length === 0) {
                await sock.sendMessage(remoteJid, { text: `╭─⬣「 📢 Aviso 」⬣\n│\n├ 💬 *Mensaje:* No se han unido nuevos miembros hoy.\n│\n╰─⬣「 *${botName}* 」⬣` }, { quoted: messageInfo });
                return;
            }

            let responseText = `╭─⬣「 🌿 *Nuevos Miembros de Hoy* 🌿 」⬣\n│\n`;
            const mentions = [];

            groupData.members.forEach((member, index) => {
                const userTag = `@${member.id.split('@')[0]}`;
                responseText += `├ ${index + 1}. ${userTag} (a las ${member.joinedAt})\n`;
                mentions.push(member.id);
            });

            responseText += `│\n╰─⬣「 *${botName}* 」⬣`;

            await sock.sendMessage(remoteJid, { text: responseText, mentions: mentions }, { quoted: messageInfo });

        } catch (error) {
            logger.error('Error al leer o procesar new_members.json:', error);
            await sock.sendMessage(remoteJid, { text: 'Ocurrió un error al obtener la lista de nuevos miembros.' }, { quoted: messageInfo });
        }
    },
};