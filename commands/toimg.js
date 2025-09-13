const sharp = require('sharp');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');

// Función para convertir un stream a un buffer
const streamToBuffer = async (stream) => {
    const chunks = [];
    for await (const chunk of stream) {
        chunks.push(chunk);
    }
    return Buffer.concat(chunks);
};

module.exports = {
    name: '.toimg',
    public: false,
    description: 'Convierte un sticker a una imagen PNG.',
    run: async (sock, messageInfo, args) => {
        const { remoteJid } = messageInfo.key;

        const quotedMsg = messageInfo.message.extendedTextMessage?.contextInfo?.quotedMessage;
        if (!quotedMsg || !quotedMsg.stickerMessage) {
            await sock.sendMessage(remoteJid, { text: 'Por favor, responde a un sticker para convertirlo en imagen.' }, { quoted: messageInfo });
            return;
        }

        try {
            // Usar downloadContentFromMessage para apuntar directamente al sticker citado
            const stream = await downloadContentFromMessage(quotedMsg.stickerMessage, 'sticker');
            const stickerBuffer = await streamToBuffer(stream);

            // Convertir a PNG usando sharp
            const imageBuffer = await sharp(stickerBuffer).toFormat('png').toBuffer();

            // Enviar la imagen
            await sock.sendMessage(remoteJid, { image: imageBuffer }, { quoted: messageInfo });

        } catch (error) {
            console.error('Error al convertir sticker a imagen:', error);
            let replyText = 'Ocurrió un error al intentar convertir el sticker.';
            
            if (error.message && error.message.includes('empty media key')) {
                replyText = 'No se pudo convertir este sticker. Es posible que sea muy antiguo o de un tipo no compatible.';
            }
            
            await sock.sendMessage(remoteJid, { text: replyText }, { quoted: messageInfo });
        }
    },
};