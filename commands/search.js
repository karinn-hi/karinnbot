const axios = require('axios');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');

// URL base de la API no oficial de Rule34.
// Se usa el formato JSON para facilitar el parseo.
const R34_API_URL = 'https://api.rule34.xxx/index.php?page=dapi&s=post&q=index&json=1';

module.exports = {
    name: '.search',
    public: false, // ¡IMPORTANTE! Comando privado solo para el dueño.
    description: 'Busca una imagen en Rule34. Uso: .search <tags>',
    async run(sock, message, args) {
        const botName = BOT_NAME || 'Bot';

        if (args.length === 0) {
            return sock.sendMessage(message.key.remoteJid, { text: 'Debes proporcionar uno o más tags para buscar. Ejemplo: `.search elden_ring`' }, { quoted: message });
        }

        // Unir los argumentos para formar los tags de búsqueda.
        // La API usa espacios para separar tags, pero es mejor usar guiones bajos.
        const tags = args.join('_');

        try {
            await sock.sendMessage(message.key.remoteJid, { react: { text: '⏳', key: message.key } });

            const response = await axios.get(R34_API_URL, {
                params: {
                    tags: tags,
                    limit: 10 // Pedimos 10 para tener algo de variedad
                }
            });

            // La API devuelve un array vacío si no hay resultados.
            if (!response.data || response.data.length === 0) {
                await sock.sendMessage(message.key.remoteJid, { react: { text: '❌', key: message.key } });
                return sock.sendMessage(message.key.remoteJid, { text: `No se encontraron resultados para los tags: *${tags.replace(/_/g, ' ')}*` }, { quoted: message });
            }

            // Seleccionar un resultado aleatorio de los obtenidos.
            const randomPost = response.data[Math.floor(Math.random() * response.data.length)];
            const imageUrl = randomPost.file_url;

            if (!imageUrl) {
                throw new Error('El post seleccionado de la API no tiene una URL de imagen válida.');
            }

            // Enviar la imagen encontrada.
            await sock.sendMessage(message.key.remoteJid, {
                image: { url: imageUrl },
                caption: `Resultado para: *${tags.replace(/_/g, ' ')}*`
            }, { quoted: message });

            await sock.sendMessage(message.key.remoteJid, { react: { text: '✅', key: message.key } });

        } catch (error) {
            logger.error('Error en el comando .search:', { err: error.message });
            await sock.sendMessage(message.key.remoteJid, { react: { text: '❌', key: message.key } });
            await sock.sendMessage(message.key.remoteJid, { text: 'Ocurrió un error al contactar la API de Rule34 o al procesar la respuesta.' }, { quoted: message });
        }
    }
};
