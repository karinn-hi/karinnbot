const axios = require('axios');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');

const JIKAN_API_URL = 'https://api.jikan.moe/v4/schedules';

// Mapeo de días de la semana de español a inglés para la API y para mostrar
const dayMap = {
    domingo: { api: 'sunday', display: 'Domingo' },
    lunes: { api: 'monday', display: 'Lunes' },
    martes: { api: 'tuesday', display: 'Martes' },
    miércoles: { api: 'wednesday', display: 'Miércoles' },
    miercoles: { api: 'wednesday', display: 'Miércoles' }, // Alias sin tilde
    jueves: { api: 'thursday', display: 'Jueves' },
    viernes: { api: 'friday', display: 'Viernes' },
    sábado: { api: 'saturday', display: 'Sábado' },
    sabado: { api: 'saturday', display: 'Sábado' } // Alias sin tilde
};

module.exports = {
    name: '.estrenos',
    public: true,
    description: 'Muestra los animes que se emiten en un día específico. Uso: .estrenos [día]',
    async run(sock, message, args) {
        const botName = BOT_NAME || 'Bot';
        let targetDayApi = '';
        let targetDayDisplay = '';

        try {
            if (args.length === 0) {
                // Si no hay argumentos, obtener el día de hoy
                const todayIndex = new Date().getDay();
                const todayEntry = Object.values(dayMap)[todayIndex];
                targetDayApi = todayEntry.api;
                targetDayDisplay = todayEntry.display;
            } else {
                // Si hay argumentos, buscar el día en el mapa
                const userInput = args[0].toLowerCase();
                const mappedDay = dayMap[userInput];
                if (!mappedDay) {
                    return sock.sendMessage(message.key.remoteJid, { text: 'Día no válido. Por favor, usa un día de la semana (ej: lunes, martes, etc.).' }, { quoted: message });
                }
                targetDayApi = mappedDay.api;
                targetDayDisplay = mappedDay.display;
            }

            const response = await axios.get(JIKAN_API_URL, {
                params: { filter: targetDayApi }
            });

            const animes = response.data.data;

            let responseText = `╭─⬣「 🔥 Estrenos del ${targetDayDisplay} 🔥 」⬣\n│\n`;

            if (!animes || animes.length === 0) {
                responseText += `├ 😴 No hay estrenos programados para este día.\n`;
            } else {
                // Limitar la lista para no hacerla excesivamente larga
                const animesToShow = animes.slice(0, 20);
                animesToShow.forEach(anime => {
                    responseText += `├ 📺 *${anime.title}*\n`;
                });
                if (animes.length > 20) {
                    responseText += `├ ... y ${animes.length - 20} más.\n`;
                }
            }

            responseText += `│\n╰─⬣「 *Horarios de emisión en Japón* 」⬣`;

            await sock.sendMessage(message.key.remoteJid, { text: responseText });

        } catch (error) {
            logger.error('Error al obtener los estrenos de Jikan:', { err: error.message });
            await sock.sendMessage(message.key.remoteJid, { text: 'Ocurrió un error al buscar el calendario de emisiones. La API podría no estar disponible.' }, { quoted: message });
        }
    }
};