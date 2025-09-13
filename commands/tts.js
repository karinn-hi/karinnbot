const gTTS = require('gtts');
const fs = require('fs').promises;
const path = require('path');

module.exports = {
  name: '.tts',
  description: 'Convierte texto a voz. Uso: .tts <texto>.',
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
      const loadingMessage = `╭─⬣「 *Convirtiendo Texto a Voz...* 」⬣\n│\n├ ⏳ Por favor, espera un momento.\n│\n╰─⬣「 *${botName}* 」⬣`;
      sentLoadingMessage = await sock.sendMessage(remoteJid, { text: loadingMessage }, { quoted: m });

      const texto = args.join(' ');
      if (!texto) {
        const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Escribe un texto después de .tts\n│\n╰─⬣「 *${botName}* 」⬣`;
        await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
        await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
        return;
      }

      const tempPath = path.join(__dirname, '../temp', `tts-${Date.now()}.mp3`);
      await fs.mkdir(path.dirname(tempPath), { recursive: true }); // Ensure temp directory exists
      const gtts = new gTTS(texto, 'es');

      await new Promise((resolve, reject) => {
        gtts.save(tempPath, async (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });

      await sock.sendMessage(remoteJid, { audio: { path: tempPath }, mimetype: 'audio/mp4', ptt: true, caption: 'Texto convertido a voz!' }, { quoted: m });
      const successMessage = `╭─⬣「 ✅ *Texto a Voz Convertido* ✅ 」⬣\n│\n├ 💬 *Estado:* ¡Tu audio está listo!\n│\n╰─⬣「 *${botName}* 」⬣`;
      await sock.sendMessage(remoteJid, { text: successMessage, edit: sentLoadingMessage.key });
      await sock.sendMessage(remoteJid, { react: { text: '✅', key: m.key } });
      await fs.unlink(tempPath);

    } catch (err) {
      console.error("Error en el comando .tts:", err);
      const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Error al convertir texto a voz.\n│\n╰─⬣「 *${botName}* 」⬣`;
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