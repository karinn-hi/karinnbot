const axios = require('axios');

module.exports = {
  name: '.tt',
  description: 'Descarga videos de TikTok sin marca de agua. Uso: .tt <url_de_tiktok>',
  async run(sock, m, args) {
    const { remoteJid } = m.key;
    const botName = sock.user.name || 'BotKittie Dev';
    let sentLoadingMessage; // Para poder editar el mensaje de carga

    try {
      // 1. Enviar indicador de presencia (escribiendo)
      await sock.sendPresenceUpdate('composing', remoteJid);

      // 2. Reaccionar al mensaje original con un emoji de procesamiento
      await sock.sendMessage(remoteJid, { react: { text: '⏳', key: m.key } });

      // Enviar mensaje inicial de carga
      const loadingMessage = `╭─⬣「 *Descargando TikTok...* 」⬣\n│\n├ ⏳ Por favor, espera un momento.\n│\n╰─⬣「 *${botName}* 」⬣`;
      sentLoadingMessage = await sock.sendMessage(remoteJid, { text: loadingMessage }, { quoted: m });

      const url = args[0];
      if (!url || !url.includes('tiktok.com')) {
        const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Proporciona una URL válida de TikTok.\n│\n╰─⬣「 *${botName}* 」⬣`;
        await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
        await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
        return;
      }

      // Puedes usar una API pública o tu propio endpoint para descargar videos de TikTok
      const api = `https://api.tiklydown.me/api/download?url=${encodeURIComponent(url)}`;
      const { data } = await axios.get(api);

      if (data && data.video && data.video.noWatermark) {
        await sock.sendMessage(remoteJid, { video: { url: data.video.noWatermark }, caption: 'Video de TikTok descargado!' }, { quoted: m });
        const successMessage = `╭─⬣「 ✅ *TikTok Descargado* ✅ 」⬣\n│\n├ 💬 *Estado:* ¡Tu video de TikTok está listo!\n│\n╰─⬣「 *${botName}* 」⬣`;
        await sock.sendMessage(remoteJid, { text: successMessage, edit: sentLoadingMessage.key });
        await sock.sendMessage(remoteJid, { react: { text: '✅', key: m.key } });
      } else {
        const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No se pudo descargar el video.\n│\n╰─⬣「 *${botName}* 」⬣`;
        await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
        await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
      }
    } catch (err) {
      console.error("Error en el comando .tt:", err);
      const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Error al descargar el video.\n│\n╰─⬣「 *${botName}* 」⬣`;
      if (sentLoadingMessage) {
          await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
      } else {
          await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: m });
      }
      await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
    } finally {
        await sock.sendPresenceUpdate('available', remoteJid);
    }
  }
};