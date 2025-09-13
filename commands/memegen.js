const Jimp = require('jimp');
const fs = require('fs').promises;
const path = require('path');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

module.exports = {
  name: '.memegen',
  description: 'Crea un meme con texto arriba y abajo. Uso: .memegen texto_arriba | texto_abajo (respondiendo a imagen).',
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
      const loadingMessage = `╭─⬣「 *Generando Meme...* 」⬣\n│\n├ ⏳ Por favor, espera un momento.\n│\n╰─⬣「 *${botName}* 」⬣`;
      sentLoadingMessage = await sock.sendMessage(remoteJid, { text: loadingMessage }, { quoted: m });

      if (!m.message.extendedTextMessage || !m.message.extendedTextMessage.contextInfo || !m.message.extendedTextMessage.contextInfo.quotedMessage || !m.message.extendedTextMessage.contextInfo.quotedMessage.imageMessage) {
        const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Responde a una imagen con .memegen texto_arriba | texto_abajo\n│\n╰─⬣「 *${botName}* 」⬣`;
        await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
        await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
        return;
      }

      const quoted = m.message.extendedTextMessage.contextInfo;
      const mediaMessage = {
        key: { remoteJid: m.key.remoteJid, id: quoted.stanzaId, participant: quoted.participant },
        message: quoted.quotedMessage
      };
      const buffer = await downloadMediaMessage(mediaMessage, 'buffer');
      if (!buffer) {
        const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* No se pudo descargar la imagen.\n│\n╰─⬣「 *${botName}* 」⬣`;
        await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
        await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
        return;
      }

      const [topText, bottomText] = args.join(' ').split('|').map(t => t.trim());
      const image = await Jimp.read(buffer);
      const font = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
      image.print(font, 10, 10, { text: topText || '', alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER }, image.bitmap.width - 20, 40);
      image.print(font, 10, image.bitmap.height - 50, { text: bottomText || '', alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER }, image.bitmap.width - 20, 40);
      const tempPath = path.join(__dirname, '../temp', `meme-${Date.now()}.jpg`);
      await fs.mkdir(path.dirname(tempPath), { recursive: true }); // Ensure temp directory exists
      await image.quality(80).writeAsync(tempPath);

      await sock.sendMessage(remoteJid, { image: { path: tempPath }, caption: 'Meme generado!' }, { quoted: m });
      const successMessage = `╭─⬣「 ✅ *Meme Generado* ✅ 」⬣\n│\n├ 💬 *Estado:* ¡Tu meme está listo!\n│\n╰─⬣「 *${botName}* 」⬣`;
      await sock.sendMessage(remoteJid, { text: successMessage, edit: sentLoadingMessage.key });
      await sock.sendMessage(remoteJid, { react: { text: '✅', key: m.key } });
      await fs.unlink(tempPath);

    } catch (err) {
      console.error("Error en el comando .memegen:", err);
      const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Error al generar el meme.\n│\n╰─⬣「 *${botName}* 」⬣`;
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