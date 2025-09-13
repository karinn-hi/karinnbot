const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');

module.exports = {
  name: '.resize',
  description: 'Redimensiona una imagen a un ancho y alto específicos. Uso: .resize <ancho> <alto> (respondiendo a imagen).',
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
      const loadingMessage = `╭─⬣「 *Redimensionando Imagen...* 」⬣\n│\n├ ⏳ Por favor, espera un momento.\n│\n╰─⬣「 *${botName}* 」⬣`;
      sentLoadingMessage = await sock.sendMessage(remoteJid, { text: loadingMessage }, { quoted: m });

      let mediaMessage;
      if (m.message.imageMessage) {
        mediaMessage = { key: m.key, message: { imageMessage: m.message.imageMessage } };
      } else if (
        m.message.extendedTextMessage &&
        m.message.extendedTextMessage.contextInfo &&
        m.message.extendedTextMessage.contextInfo.quotedMessage &&
        m.message.extendedTextMessage.contextInfo.quotedMessage.imageMessage
      ) {
        const quoted = m.message.extendedTextMessage.contextInfo;
        mediaMessage = {
          key: { remoteJid: m.key.remoteJid, id: quoted.stanzaId, participant: quoted.participant },
          message: quoted.quotedMessage
        };
      }
      if (!mediaMessage) {
        const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Envía o responde a una imagen con .resize ancho alto\n│\n╰─⬣「 *${botName}* 」⬣`;
        await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
        await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
        return;
      }
      if (!args[0] || !args[1] || isNaN(args[0]) || isNaN(args[1])) {
        const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Debes especificar ancho y alto. Ejemplo: .resize 300 300\n│\n╰─⬣「 *${botName}* 」⬣`;
        await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
        await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
        return;
      }
      
      const buffer = await downloadMediaMessage(mediaMessage, 'buffer');
      const resized = await sharp(buffer).resize(parseInt(args[0]), parseInt(args[1])).toBuffer();
      const tempPath = path.join(__dirname, '../temp', `resize-${Date.now()}.jpg`);
      await fs.mkdir(path.dirname(tempPath), { recursive: true }); // Ensure temp directory exists
      await fs.writeFile(tempPath, resized);

      await sock.sendMessage(remoteJid, { image: { path: tempPath }, caption: 'Imagen redimensionada!' }, { quoted: m });
      const successMessage = `╭─⬣「 ✅ *Imagen Redimensionada* ✅ 」⬣\n│\n├ 💬 *Estado:* ¡Tu imagen redimensionada está lista!\n│\n╰─⬣「 *${botName}* 」⬣`;
      await sock.sendMessage(remoteJid, { text: successMessage, edit: sentLoadingMessage.key });
      await sock.sendMessage(remoteJid, { react: { text: '✅', key: m.key } });
      await fs.unlink(tempPath);

    } catch (err) {
      console.error("Error en el comando .resize:", err);
      const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣\n│\n├ 💬 *Mensaje:* Error al redimensionar la imagen.\n│\n╰─⬣「 *${botName}* 」⬣`;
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