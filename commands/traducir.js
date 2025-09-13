const axios = require('axios');

module.exports = {
  name: '.traducir',
  description: 'Traduce texto a otro idioma. Uso: .traducir <idioma> <texto>.',
  async run(sock, m, args) {
    const botName = sock.user.name || 'BotKittie Dev';
    let sentLoadingMessage; // Declare sentLoadingMessage here

    try {
      // 1. Send typing indicator
      await sock.sendPresenceUpdate('composing', m.key.remoteJid);

      // 2. React to the original message with a processing emoji
      await sock.sendMessage(m.key.remoteJid, { react: { text: '⏳', key: m.key } });

      // Send initial loading message
      const loadingMessage = `╭─⬣「 *Traduciendo Texto...* 」⬣
│
├ ⏳ Por favor, espera un momento.
│
╰─⬣「 *${botName}* 」⬣`;
      sentLoadingMessage = await sock.sendMessage(m.key.remoteJid, { text: loadingMessage }, { quoted: m });

      const idioma = args.shift();
      const texto = args.join(' ');
      if (!idioma || !texto) {
        const usageMessage = `╭─⬣「 💡 Uso Correcto 💡 」⬣
│
├ 💬 *Mensaje:* Uso: .traducir <idioma> <texto>
│
╰─⬣「 *${botName}* 」⬣`;
        await sock.sendMessage(m.key.remoteJid, { text: usageMessage, edit: sentLoadingMessage.key });
        await sock.sendMessage(m.key.remoteJid, { react: { text: '❌', key: m.key } });
        return;
      }
      const { data } = await axios.post('https://libretranslate.de/translate', {
        q: texto,
        source: 'auto',
        target: idioma,
        format: 'text'
      });
      const translatedText = data.translatedText;
      const responseMessage = `╭─⬣「 🌐 Traducción 🌐 」⬣
│
├ 🗣️ *Original:* ${texto.substring(0, 100)}${texto.length > 100 ? '...' : ''}
├ ➡️ *Traducido a:* ${idioma}
│
├ 📝 *Resultado:*
│   ${translatedText}
│
╰─⬣「 *${botName}* 」⬣`;
      await sock.sendMessage(m.key.remoteJid, { text: responseMessage, edit: sentLoadingMessage.key });

      // 3. Change reaction to success emoji
      await sock.sendMessage(m.key.remoteJid, { react: { text: '✅', key: m.key } });

    } catch (err) {
      logger.error({ err }, 'Error en el comando .traducir');
      const errorMessage = `╭─⬣「 ❌ Error de Traducción ❌ 」⬣
│
├ 💬 *Mensaje:* No se pudo traducir el texto.
│          Asegúrate de que el idioma de destino
│          sea válido (ej: 'en', 'es', 'fr').
│
╰─⬣「 *${botName}* 」⬣`;
      // Ensure sentLoadingMessage is defined before trying to edit
      if (sentLoadingMessage) {
          await sock.sendMessage(m.key.remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
      } else {
          await sock.sendMessage(m.key.remoteJid, { text: errorMessage }, { quoted: m });
      }
      // Change reaction to error emoji
      await sock.sendMessage(m.key.remoteJid, { react: { text: '❌', key: m.key } });
    } finally {
        // Always set presence back to available
        await sock.sendPresenceUpdate('available', m.key.remoteJid);
    }
  }
};