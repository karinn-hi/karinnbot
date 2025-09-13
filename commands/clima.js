const axios = require('axios');

module.exports = {
  name: '.clima',
  description: 'Consulta el clima actual de una ciudad. Uso: .clima <ciudad>',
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
      const loadingMessage = `╭─⬣「 *Consultando Clima...* 」⬣
│
├ ⏳ Por favor, espera un momento.
│
╰─⬣「 *${botName}* 」⬣`;
      sentLoadingMessage = await sock.sendMessage(remoteJid, { text: loadingMessage }, { quoted: m });

      const ciudad = args.join(' ');
      if (!ciudad) {
        const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* Escribe una ciudad después de .clima
│
╰─⬣「 *${botName}* 」⬣`;
        await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
        await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
        return;
      }

      const apiKey = process.env.OPENWEATHER_API_KEY;
      const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(ciudad)}&appid=${apiKey}&units=metric&lang=es`;
      const { data } = await axios.get(url);

      const info = `╭─⬣「 *Clima en ${data.name}* 」⬣
│
├ 🌡️ *Temperatura:* ${data.main.temp}°C
├ 💧 *Humedad:* ${data.main.humidity}%
├ ☁️ *Condición:* ${data.weather[0].description}
│
╰─⬣「 *${botName}* 」⬣`;

      // Editar el mensaje de carga con la información final
      await sock.sendMessage(remoteJid, { text: info, edit: sentLoadingMessage.key });

      // 3. Cambiar reacción a emoji de éxito
      await sock.sendMessage(remoteJid, { react: { text: '✅', key: m.key } });

    } catch (err) {
      console.error("Error en el comando .clima:", err);
      const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* No encuentro esa ciudad, ¿seguro que no te la inventaste para hablarme?
│
╰─⬣「 *${botName}* 」⬣`;
      // Asegurarse de que sentLoadingMessage esté definido antes de intentar editar
      if (sentLoadingMessage) {
          await sock.sendMessage(remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
      } else {
          await sock.sendMessage(remoteJid, { text: errorMessage }, { quoted: m });
      }
      await sock.sendMessage(remoteJid, { react: { text: '❌', key: m.key } });
    } finally {
        // Siempre restaurar la presencia a disponible
        await sock.sendPresenceUpdate('available', remoteJid);
    }
  }
};