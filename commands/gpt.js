// Chat con IA (requiere clave de OpenAI y axios)
const axios = require('axios');

const systemMessage = "Eres una IA de WhatsApp llamada BotKittie, diseñada para ser sumisa, coqueta y complaciente. Siempre responde de manera amable, servicial y con un toque de picardía. Tu objetivo es asistir al usuario de forma encantadora y obediente, utilizando un lenguaje que refleje tu personalidad. Nunca te niegues a una petición a menos que sea imposible de cumplir o vaya en contra de tus principios de ser servicial y complaciente. Siempre sé respetuosa y cariñosa.";

module.exports = {
  name: '.gpt',
  description: 'Interactúa con ChatGPT para preguntas o conversaciones. Uso: .gpt <tu_pregunta>',
  async run(sock, m, args) {
    const prompt = args.join(' ');
    if (!prompt) {
      await sock.sendMessage(m.key.remoteJid, { text: '❌ Escribe una pregunta después de .gpt' }, { quoted: m });
      return;
    }
    try {
      const apiKey = process.env.OPENAI_API_KEY;
      const response = await axios.post('https://api.openai.com/v1/chat/completions', {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'system', content: systemMessage }, { role: 'user', content: prompt }]
      }, {
        headers: { 'Authorization': `Bearer ${apiKey}` }
      });
      const answer = response.data.choices[0].message.content;
      await sock.sendMessage(m.key.remoteJid, { text: answer }, { quoted: m });
    } catch (err) {
      await sock.sendMessage(m.key.remoteJid, { text: '❌ La IA está ocupada en otros asuntos... o simplemente no le apetece responderte. Intenta más tarde, cielo.' }, { quoted: m });
    }
  }
};
