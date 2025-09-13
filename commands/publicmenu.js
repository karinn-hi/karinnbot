const logger = require('../utils/logger');

// Lista de comandos públicos curada y formateada para el menú
const publicCommandsList = [
    { name: '.anime', description: 'Busca información sobre un anime o personaje.' },
    { name: '.cerrar', description: 'Cierra la encuesta activa y muestra los resultados.' },
    { name: '.chiste', description: 'Cuenta un chiste de la lista local.' },
    { name: '.encuesta', description: 'Crea una encuesta. Uso: .encuesta Pregunta | Opción 1 | Opción 2' },
    { name: '.estrenos', description: 'Muestra los animes que se emiten en un día específico.' },
    { name: '.filter', description: 'Aplica un filtro a una imagen (ver .filtros).' },
    { name: '.gemini', description: 'Interactúa con el modelo Gemini de Google AI.' },
    { name: '.ia', description: 'Aplica un filtro IA a una imagen. Uso: .ia <filtro> (anime, cartoon, color, deepdream).' },
    { name: '.mood', description: 'Crea un sticker aleatorio basado en tu estado de ánimo.' },
    { name: '.notes', description: 'Muestra todas las notas guardadas en el grupo.' },
    { name: '.nuevos', description: 'Muestra los nuevos miembros que se unieron hoy.' },
    { name: '.ost', description: 'Busca y descarga el opening/ending de un anime.' },
    { name: '.pregunta', description: 'Envía una pregunta aleatoria o por categoría.' },
    { name: '.rank', description: 'Muestra tu nivel y rango en el grupo.' },
    { name: '.resultados', description: 'Muestra los resultados actuales de la encuesta.' },
    { name: '.stv', description: 'Convierte videos o GIFs en stickers animados.' },
    { name: '.togif', description: 'Convierte videos o GIFs en stickers GIF animados.' },
    { name: '.towebm', description: 'Convierte un video a formato WebM.' },
    { name: '.votar', description: 'Vota en la encuesta activa. Uso: .votar <número>' }
];

module.exports = {
    name: '.publicmenu',
    description: 'Muestra una lista de comandos públicos disponibles.',
    public: true,
    async run(sock, message, args) {
        const botName = sock.user.name || 'BotKittie Dev';
        const creator = 'X/Karinn_icee';
        const prefix = '.';

        try {
            let commandListText = publicCommandsList
                .map(cmd => `│ • ${cmd.name}: ${cmd.description}`)
                .join('\n');

            const menuText = `╭─⬣「 *Menú Público* 」⬣\n│\n├ 🤖 *Bot:* ${botName}\n├ 👑 *Creador:* ${creator}\n├ 🔧 *Prefijo:* ${prefix}\n│\n├─⬣「 *Comandos Disponibles* 」⬣\n│\n${commandListText}\n│\n╰─⬣「 *${botName}* 」⬣`;

            await sock.sendMessage(message.key.remoteJid, { text: menuText }, { quoted: message });

        } catch (error) {
            logger.error({ err: error }, 'Error en el comando .publicmenu');
            await sock.sendMessage(message.key.remoteJid, { text: `❌ Ocurrió un error al generar el menú público.` }, { quoted: message });
        }
    }
};