// Transcribe notas de voz a texto (requiere vosk o API externa)
module.exports = {
  name: '.voz',
  description: 'Transcribe notas de voz a texto. Requiere configuración adicional.',
  async run(sock, m, args) {
    await sock.sendMessage(m.key.remoteJid, { text: '⚠️ Función de transcripción de voz requiere configuración de API o modelo local.' }, { quoted: m });
  }
};
