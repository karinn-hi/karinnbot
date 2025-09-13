const QRCode = require('qrcode');
const fs = require('fs').promises;
const path = require('path');

module.exports = {
  name: '.qr',
  description: 'Genera un código QR a partir de texto o URL. Uso: .qr <texto_o_url>',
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
      const loadingMessage = `╭─⬣「 *Generando Código QR...* 」⬣\n│\n├ ⏳ Por favor, espera un momento.\n│\n╰─⬣「 *${botName}* 」⬣`;
      sentLoadingMessage = await sock.sendMessage(remoteJid, { text: loadingMessage }, { quoted: m });

      const texto = args.join(' ');
      if (!texto) {
        const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Escribe un texto después de .qr\n│\n╰─⬣「 *${botName}* 」⬣`;
        await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
        await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
        return;
      }

      const tempPath = path.join(__dirname, '../temp', `qr-${Date.now()}.png`);
      await fs.mkdir(path.dirname(tempPath), { recursive: true }); // Ensure temp directory exists
      await QRCode.toFile(tempPath, texto);

      await sock.sendMessage(remoteJid, { image: { path: tempPath }, caption: 'Código QR generado!' }, { quoted: m });
      const successMessage = `╭─⬣「 ✅ *Código QR Generado* ✅ 」⬣\n│\n├ 💬 *Estado:* ¡Tu código QR está listo!\n│\n╰─⬣「 *${botName}* 」⬣`;
      await sock.sendMessage(remoteJid, { text: successMessage, edit: sentLoadingMessage.key });
      await sock.sendMessage(remoteJid, { react: { text: '✅', key: m.key } });
      await fs.unlink(tempPath);

    } catch (err) {
      console.error("Error en el comando .qr:", err);
      const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Error al generar el código QR.\n│\n╰─⬣「 *${botName}* 」⬣`;
      if (sentLoadingMessage) {
          await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
      } else {
          await sock.sendMessage(remoteJId, { text: errorMessage }, { quoted: m });
      }
      await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
    } finally {
        await sock.sendPresenceUpdate('available', remoteJid);
    }
  }
};