// Generar texto falso (fake quote)
module.exports = {
  name: '.fake',
  description: 'Genera un mensaje falso con nombre y texto personalizados. Uso: .fake <nombre>|<mensaje>',
  async run(sock, m, args) {
    const [nombre, ...mensajeArr] = args.join(' ').split('|');
    const mensaje = mensajeArr.join('|').trim();
    if (!nombre || !mensaje) {
      await sock.sendMessage(m.key.remoteJid, { text: '❌ Uso: .fake <nombre>|<mensaje>' }, { quoted: m });
      return;
    }
    await sock.sendMessage(m.key.remoteJid, {
      text: mensaje,
      contextInfo: {
        participant: '0@s.whatsapp.net',
        remoteJid: 'status@broadcast',
        quotedMessage: {
          conversation: mensaje
        },
        mentionedJid: [],
        forwardingScore: 999,
        isForwarded: true,
        quotedParticipant: '0@s.whatsapp.net',
        quotedStanzaId: 'FAKEID',
        ephemeralExpiration: 0,
        externalAdReply: {
          title: nombre,
          body: mensaje,
          mediaType: 1
        }
      }
    }, { quoted: m });
  }
};
