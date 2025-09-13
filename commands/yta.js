const ytdl = require('ytdl-core');
const fs = require('fs').promises;
const path = require('path');
const ffmpeg = require('fluent-ffmpeg');

module.exports = {
  name: '.yta',
  description: 'Descarga solo el audio de YouTube en MP3. Uso: .yta <url_de_youtube>',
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
      const loadingMessage = `╭─⬣「 *Descargando Audio de YouTube...* 」⬣\n│\n├ ⏳ Por favor, espera un momento.\n│\n╰─⬣「 *${botName}* 」⬣`;
      sentLoadingMessage = await sock.sendMessage(remoteJid, { text: loadingMessage }, { quoted: m });

      const url = args[0];
      if (!url || !ytdl.validateURL(url)) {
        const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Proporciona una URL válida de YouTube.\n│\n╰─⬣「 *${botName}* 」⬣`;
        await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
        await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
        return;
      }

      const info = await ytdl.getInfo(url);
      const title = info.videoDetails.title.replace(/[^a-zA-Z0-9]/g, '_');
      const filePath = path.join(__dirname, '../temp', `${title}.mp3`);
      await fs.mkdir(path.dirname(filePath), { recursive: true }); // Ensure temp directory exists

      const stream = ytdl(url, { quality: 'highestaudio' });
      
      await new Promise((resolve, reject) => {
        ffmpeg(stream)
          .audioBitrate(128)
          .save(filePath)
          .on('end', resolve)
          .on('error', reject);
      });

      await sock.sendMessage(remoteJid, { audio: { path: filePath }, mimetype: 'audio/mp4', caption: 'Audio de YouTube descargado!' }, { quoted: m });
      const successMessage = `╭─⬣「 ✅ *Audio de YouTube Descargado* ✅ 」⬣\n│\n├ 💬 *Estado:* ¡Tu audio está listo!\n│\n╰─⬣「 *${botName}* 」⬣`;
      await sock.sendMessage(remoteJid, { text: successMessage, edit: sentLoadingMessage.key });
      await sock.sendMessage(remoteJid, { react: { text: '✅', key: m.key } });
      await fs.promises.unlink(filePath); // Use async unlink

    } catch (err) {
      console.error("Error en el comando .yta:", err);
      const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Error al descargar el audio: ${err.message}\n│\n╰─⬣「 *${botName}* 」⬣`;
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