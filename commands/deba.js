module.exports = {
    name: '.deba',
    description: 'Inicia un debate en el grupo con un tema y reacciones 👍/👎.',
    run: async (sock, messageInfo, args) => {
        const { remoteJid } = messageInfo.key;
        const botName = sock.user.name || 'BotKittie Dev';

        const debateTopic = args.join(' ');

        if (!debateTopic) {
            const usageMessage = `╭─⬣「 *Uso Incorrecto* 」⬣
│
├ 💡 *Ejemplo:* .deba ¿La pizza con piña es un crimen?
│
╰─⬣「 *${botName}* 」⬣`;
            await sock.sendMessage(remoteJid, { text: usageMessage }, { quoted: messageInfo });
            return;
        }

        const debateMessage = `╭─⬣「 *🔥 ¡Nuevo Debate! 🔥* 」⬣
│
├ 📜 *Tema:* ${debateTopic}
│
├ ⚖️ *Instrucciones:*
│   - Reacciona con 👍 si estás a favor.
│   - Reacciona con 👎 si estás en contra.
│
├ 💬 ¡Que comience la discusión civilizada!
│
╰─⬣「 *${botName}* 」⬣`;

        try {
            const sentDebateMessage = await sock.sendMessage(remoteJid, { text: debateMessage });
            
            // Reaccionar al propio mensaje para guiar a los usuarios
            await sock.sendMessage(remoteJid, { react: { text: '👍', key: sentDebateMessage.key } });
            await sock.sendMessage(remoteJid, { react: { text: '👎', key: sentDebateMessage.key } });

        } catch (error) {
            console.error("Error en el comando .deba:", error);
            await sock.sendMessage(remoteJid, { text: '❌ Ocurrió un error al iniciar el debate.' }, { quoted: messageInfo });
        }
    }
};