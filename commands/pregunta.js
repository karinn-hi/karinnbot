const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');
const { BOT_NAME } = require('../config/config');

const QUESTIONS_FILE = path.join(__dirname, '..', 'preguntas.json');

module.exports = {
    name: '.pregunta',
    public: true,
    description: 'Envía una pregunta aleatoria o por categoría. Uso: .pregunta [categoría]',
    async run(sock, message, args) {
        const groupId = message.key.remoteJid;
        const botName = BOT_NAME || 'Bot';
        const category = args[0] ? args[0].toLowerCase() : null;

        if (!groupId.endsWith('@g.us')) {
            await sock.sendMessage(groupId, { text: 'Este comando solo está pensado para usarse en grupos.' }, { quoted: message });
            return;
        }

        try {
            const data = await fs.readFile(QUESTIONS_FILE, 'utf8');
            const allQuestions = JSON.parse(data);
            const availableCategories = Object.keys(allQuestions);

            let questionsPool = [];
            let selectedCategory = '';

            if (category) {
                // Si el usuario pide una categoría
                if (allQuestions[category]) {
                    questionsPool = allQuestions[category];
                    selectedCategory = category.charAt(0).toUpperCase() + category.slice(1);
                } else {
                    const categoriesText = availableCategories.join(', ');
                    const errorText = `╭─⬣「 ❌ Categoría no válida ❌ 」⬣
│
├ 💬 La categoría "${category}" no existe.
├ 💡 *Categorías disponibles:* ${categoriesText}
│
╰─⬣「 *${botName}* 」⬣`;
                    await sock.sendMessage(groupId, { text: errorText }, { quoted: message });
                    return;
                }
            } else {
                // Si no hay categoría, usar todas las preguntas
                questionsPool = [].concat(...Object.values(allQuestions));
                selectedCategory = 'Aleatoria';
            }

            if (questionsPool.length === 0) {
                await sock.sendMessage(groupId, { text: 'No se encontraron preguntas en la categoría seleccionada.' }, { quoted: message });
                return;
            }

            const randomQuestion = questionsPool[Math.floor(Math.random() * questionsPool.length)];

            const responseText = `╭─⬣「 🧠 Pregunta ${selectedCategory} 🧠 」⬣
│
├ 💬 *${randomQuestion}*
│
╰─⬣「 *${botName}* 」⬣`;

            await sock.sendMessage(groupId, { text: responseText });

        } catch (error) {
            if (error.code === 'ENOENT') {
                logger.error('Error: El archivo preguntas.json no existe o no se puede leer.');
                await sock.sendMessage(groupId, { text: 'Lo siento, no pude encontrar el archivo de preguntas.' }, { quoted: message });
            } else {
                logger.error('Error al ejecutar el comando .pregunta', { err: error });
                await sock.sendMessage(groupId, { text: 'Ocurrió un error al intentar obtener una pregunta.' }, { quoted: message });
            }
        }
    }
};
