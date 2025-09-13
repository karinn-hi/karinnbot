
const activityManager = require('../lib/activityManager');

// Función para generar el gráfico de barras de texto
function createBarChart(data, totalMessages) {
    if (totalMessages === 0) return '';
    const maxBarLength = 10;
    let chart = '\n├─📊 *Actividad por Día* 📊\n';
    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const maxValue = Math.max(...data);

    data.forEach((value, index) => {
        const day = days[index];
        const barLength = maxValue > 0 ? Math.round((value / maxValue) * maxBarLength) : 0;
        const bar = '█'.repeat(barLength) + ' '.repeat(maxBarLength - barLength);
        chart += `│ ${day}: ${bar} (${value})\n`;
    });

    return chart;
}

module.exports = {
    name: '.analisis',
    description: 'Muestra un análisis de la actividad del grupo en la última semana.',
    run: async (sock, messageInfo, args) => {
        const { remoteJid } = messageInfo.key;

        if (!remoteJid.endsWith('@g.us')) {
            await sock.sendMessage(remoteJid, { text: 'Este comando solo funciona en grupos.' }, { quoted: messageInfo });
            return;
        }

        const activityData = activityManager.getActivity();
        const groupActivity = activityData[remoteJid];

        if (!groupActivity) {
            await sock.sendMessage(remoteJid, { text: 'No hay datos de actividad para este grupo.' }, { quoted: messageInfo });
            return;
        }

        const oneWeekAgo = new Date().getTime() - 7 * 24 * 60 * 60 * 1000;
        
        let weeklyMessages = [];
        let userMessageCounts = {};
        let activeUsers = new Set();

        for (const userId in groupActivity) {
            const user = groupActivity[userId];
            if (user.messages && Array.isArray(user.messages)) {
                const userWeeklyMessages = user.messages.filter(ts => ts > oneWeekAgo);
                if (userWeeklyMessages.length > 0) {
                    weeklyMessages.push(...userWeeklyMessages);
                    userMessageCounts[userId] = userWeeklyMessages.length;
                    activeUsers.add(userId);
                }
            }
        }

        if (weeklyMessages.length === 0) {
            await sock.sendMessage(remoteJid, { text: 'No se ha registrado actividad en la última semana.' }, { quoted: messageInfo });
            return;
        }

        // Procesar datos
        const totalWeeklyMessages = weeklyMessages.length;
        const activeUsersCount = activeUsers.size;

        const sortedUsers = Object.entries(userMessageCounts).sort(([, a], [, b]) => b - a);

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

        // Formatear el mensaje
        let response = `╭─⬣「 📊 Análisis Semanal del Grupo 📊 」⬣\n│\n`;
        response += `├ 📈 *Total Mensajes:* ${totalWeeklyMessages}\n`;
        response += `├ 👥 *Miembros Activos:* ${activeUsersCount}\n│\n`;

        response += `├ 🥇 *Top User:* @${sortedUsers[0][0].split('@')[0]} (${sortedUsers[0][1]} msgs)\n`;
        if (sortedUsers[1]) response += `├ 🥈 *2do User:* @${sortedUsers[1][0].split('@')[0]} (${sortedUsers[1][1]} msgs)\n`;
        if (sortedUsers[2]) response += `├ 🥉 *3er User:* @${sortedUsers[2][0].split('@')[0]} (${sortedUsers[2][1]} msgs)\n`;
        response += `│\n`;

        response += `├ ☀️ *Día Pico:* ${dayNames[peakDayIndex]}\n`;
        response += `├ ⏰ *Hora Pico:* ${peakHourIndex}:00 - ${peakHourIndex + 1}:00\n`;
        response += `│`;

        response += createBarChart(days, totalWeeklyMessages);

        response += `│\n╰─⬣「 ${sock.user.name || 'WaBot'} 」⬣`;

        const mentions = sortedUsers.slice(0, 3).map(u => u[0]);

        await sock.sendMessage(remoteJid, { text: response, mentions: mentions }, { quoted: messageInfo });
    },
};
