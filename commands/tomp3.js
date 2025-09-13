const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const fs = require('fs');
const path = require('path');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

module.exports = {
  name: '.tomp3',
  description: 'Extrae el audio de un video/nota de voz y lo convierte a MP3. Responde a un video/nota de voz.',
  async run(sock, m) {
    let mediaMessage;
    if (m.message.videoMessage) {
      mediaMessage = { key: m.key, message: { videoMessage: m.message.videoMessage } };
    } else if (
      m.message.extendedTextMessage &&
      m.message.extendedTextMessage.contextInfo &&
      m.message.extendedTextMessage.contextInfo.quotedMessage &&
      m.message.extendedTextMessage.contextInfo.quotedMessage.videoMessage
    ) {
      const quoted = m.message.extendedTextMessage.contextInfo;
      mediaMessage = {
        key: { remoteJid: m.key.remoteJid, id: quoted.stanzaId, participant: quoted.participant },
        message: quoted.quotedMessage
      };
    } else {
      await sock.sendMessage(m.key.remoteJid, { text: '❌ Envía o responde a un video con .tomp3' }, { quoted: m });
      return;
    }
    try {
      const buffer = await downloadMediaMessage(mediaMessage, 'buffer');
      const tempInput = path.join(__dirname, '../temp', `video-${Date.now()}.mp4`);
      const tempOutput = path.join(__dirname, '../temp', `audio-${Date.now()}.mp3`);
      fs.writeFileSync(tempInput, buffer);
      await new Promise((resolve, reject) => {
        ffmpeg(tempInput)
          .output(tempOutput)
          .on('end', resolve)
          .on('error', reject)
          .run();
      });
      await sock.sendMessage(m.key.remoteJid, { audio: { url: tempOutput }, mimetype: 'audio/mp4' }, { quoted: m });
      fs.unlinkSync(tempInput);
      fs.unlinkSync(tempOutput);
    } catch (err) {
      await sock.sendMessage(m.key.remoteJid, { text: '❌ Error al extraer audio.' }, { quoted: m });
    }
  }
};
