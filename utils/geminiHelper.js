const { GoogleGenerativeAI } = require('@google/generative-ai');
const logger = require('./logger');

// Inicializa la API de Gemini con el modelo estable 'gemini-pro'
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

/**
 * Interactúa con la API de Google Gemini para generar contenido.
 * @param {string} prompt El prompt para enviar al modelo.
 * @returns {Promise<string|null>} El texto generado o null si hay un error.
 */
async function generateContent(prompt) {
    if (!prompt) {
        logger.warn('Se intentó llamar a Gemini con un prompt vacío.');
        return null;
    }

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        return text;
    } catch (error) {
        logger.error('Error al comunicarse con la API de Gemini:', error);
        // Devuelve null para que el comando que lo llama sepa que falló.
        return null;
    }
}

module.exports = {
    generateContent
};