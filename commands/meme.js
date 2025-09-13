const axios = require('axios');
const path = require('path');

// Lista de subreddits de memes en español
const subreddits = [
    'memesenespanol',
    'dankgentina',
    'MAAU',
    'yo_elvr',
    'LatinoPeopleTwitter',
    'memexico',
    'orslokx'
];

module.exports = {
  name: '.meme',
  description: 'Envía un meme aleatorio de subreddits en español.',
  async run(sock, m) {
    try {
      const randomSubreddit = subreddits[Math.floor(Math.random() * subreddits.length)];
      const apiUrl = `https://meme-api.com/gimme/${randomSubreddit}`;

      let meme;
      for (let i = 0; i < 5; i++) {
        const { data } = await axios.get(apiUrl);
        if (data && data.url && !data.nsfw && !data.spoiler && data.url.match(/\.(jpg|jpeg|png|gif)$/i)) {
          meme = data;
          break;
        }
      }

      if (meme && meme.url) {
        const imageResponse = await axios.get(meme.url, { responseType: 'arraybuffer' });
        const imageBuffer = Buffer.from(imageResponse.data, 'binary');
        const extension = path.extname(meme.url).toLowerCase();

        const caption = `*${meme.title}*\n_r/${meme.subreddit}_`;

        if (extension === '.gif') {
          await sock.sendMessage(
            m.key.remoteJid,
            { 
              video: imageBuffer, 
              caption: caption,
              gifPlayback: true 
            },
            { quoted: m }
          );
        } else {
          let mimetype = 'image/jpeg';
          if (extension === '.png') {
            mimetype = 'image/png';
          }
          await sock.sendMessage(
            m.key.remoteJid,
            { 
              image: imageBuffer, 
              caption: caption,
              mimetype: mimetype
            },
            { quoted: m }
          );
        }
      } else {
        await sock.sendMessage(m.key.remoteJid, { text: '❌ No se pudo encontrar un meme de imagen adecuado en este momento.' }, { quoted: m });
      }
    } catch (err) {
      console.error("Error en el comando .meme:", err);
      await sock.sendMessage(m.key.remoteJid, { text: '❌ Ocurrió un error al buscar el meme.' }, { quoted: m });
    }
  }
};