// config/config.js

module.exports = {
  BOT_NAME: process.env.BOT_NAME ? process.env.BOT_NAME.replace(/"/g, '') : 'karinnbot',
  STICKER_WATERMARK: process.env.STICKER_WATERMARK ? process.env.STICKER_WATERMARK.replace(/"/g, '') : 'karinnbot',
  // Puedes añadir más configuraciones aquí
};
