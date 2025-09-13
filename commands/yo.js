
const activityManager = require('../lib/activityManager');

module.exports = {
    name: '.yo',
    public: true,
    description: 'Muestra tus estadísticas personales de actividad y economía en el grupo.',
    run: async (sock, messageInfo, args) => {
        const { remoteJid, participant } = messageInfo.key;

        if (!remoteJid.endsWith('@g.us')) {
            await sock.sendMessage(remoteJid, { text: 'Este comando solo funciona en grupos.' }, { quoted: messageInfo });
            return;
        }

        const activityData = activityManager.getActivity();
        const groupActivity = activityData[remoteJid];
        const userData = groupActivity ? groupActivity[participant] : null;

        if (!userData || !userData.messages || userData.messages.length === 0) {
            await sock.sendMessage(remoteJid, { text: 'No tienes actividad registrada en la última semana.' }, { quoted: messageInfo });
            return;
        }

        // --- 1. Análisis de Actividad ---
        const oneWeekAgo = new Date().getTime() - 7 * 24 * 60 * 60 * 1000;
        const weeklyMessages = userData.messages.filter(ts => ts > oneWeekAgo);

        if (weeklyMessages.length === 0) {
            await sock.sendMessage(remoteJid, { text: 'No tienes actividad registrada en la última semana.' }, { quoted: messageInfo });
            return;
        }

        const days = Array(7).fill(0);
        const hours = Array(24).fill(0);
        weeklyMessages.forEach(ts => {
            const date = new Date(ts);
            days[date.getDay()]++;
            hours[date.getHours()]++;
        });

        const peakDayIndex = days.indexOf(Math.max(...days));
        const peakHourIndex = hours.indexOf(Math.max(...hours));
        const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

        // --- 2. Cálculo de Ranking ---
        let userMessageCounts = {};
        for (const userId in groupActivity) {
            const user = groupActivity[userId];
            if (user.messages && Array.isArray(user.messages)) {
                const userWeeklyMessages = user.messages.filter(ts => ts > oneWeekAgo);
                if (userWeeklyMessages.length > 0) {
                    userMessageCounts[userId] = userWeeklyMessages.length;
                }
            }
        }
        const sortedUsers = Object.keys(userMessageCounts).sort((a, b) => userMessageCounts[b] - userMessageCounts[a]);
        const userRank = sortedUsers.indexOf(participant) + 1;

        // --- 3. Datos de Economía ---
        const balance = activityManager.getPoints(remoteJid, participant);

        // --- 4. Formatear Mensaje ---
        let response = `╭─⬣「 👤 Tu Perfil de Actividad 👤 」⬣\n│\n`;
        response += `├ 💬 *Mensajes (7d):* ${weeklyMessages.length}\n`;
        response += `├ 🏆 *Ranking del Grupo:* #${userRank} de ${sortedUsers.length}\n`;
        response += `│\n`;
        response += `├ ☀️ *Tu Día Pico:* ${dayNames[peakDayIndex]}\n`;
        response += `├ ⏰ *Tu Hora Pico:* ${peakHourIndex}:00 - ${peakHourIndex + 1}:00\n`;
        response += `│\n`;
        response += `├ 🪙 *Saldo:* ${balance} Puntos\n`;
        response += `│\n╰─⬣「 ${sock.user.name || 'WaBot'} 」⬣`;

        await sock.sendMessage(remoteJid, { text: response }, { quoted: messageInfo });
    },
};
