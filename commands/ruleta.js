module.exports = {
    name: '.ruleta',
    description: 'Sugiere una actividad aleatoria para hacer en el grupo.',
    isOwner: true, // Solo el dueño puede usar este comando
    run: async (sock, messageInfo, args) => {
        const botName = sock.user.name || 'BotKittie Dev';

        // Lista de actividades variadas
        const activities = [
            "Enviar los mejores memes que tengan.",
            "Manden fotos de sus mascotas. 🐶🐱",
            "Cuenten un chiste, no importa si es malo.",
            "Recomienden una canción que no puedan parar de escuchar. 🎵",
            "Debatan sobre la última película o serie que vieron. 🎬",
            "Inicien una cadena de videos graciosos. 😂",
            "Busquen y envíen una foto de un cosplay increíble.",
            "Debate serio: ¿La pizza lleva piña o no? 🍍",
            "Compartan un dato curioso que hayan aprendido esta semana.",
            "Jueguen a 'adivina la película' usando solo emojis.",
            "Hagan un sticker con la última foto de su galería.",
            "Manden un audio cantando el estribillo de una canción.",
            "Compartan una foto de lo que están comiendo o bebiendo.",
            "Recomienden un libro o un cómic."
        ];

        try {
            // Reaccionar al mensaje original para dar feedback visual
            await sock.sendMessage(messageInfo.key.remoteJid, { react: { text: '🎡', key: messageInfo.key } });

            // Seleccionar una actividad aleatoria
            const randomIndex = Math.floor(Math.random() * activities.length);
            const selectedActivity = activities[randomIndex];

            // Formatear el mensaje de respuesta con el estilo del bot
            const responseText = `╭─⬣「 🎡 Ruleta de Actividades 🎡 」⬣
│
├ 🎲 ¡La actividad elegida para hoy es!
│
├─➤ *${selectedActivity}*
│
╰─⬣「 *${botName}* 」⬣`;

            // Enviar el mensaje con la actividad
            await sock.sendMessage(messageInfo.key.remoteJid, { text: responseText }, { quoted: messageInfo });

        } catch (error) {
            console.error('Error en el comando .ruleta:', error);
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 Ocurrió un error al intentar girar la ruleta.
│
╰─⬣「 *${botName}* 」⬣`;
            await sock.sendMessage(messageInfo.key.remoteJid, { text: errorMessage }, { quoted: messageInfo });
        }
    }
};
