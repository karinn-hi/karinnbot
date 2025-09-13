const { isOwner } = require('../middlewares/ownerOnly');
const logger = require('../utils/logger');

module.exports = {
    name: '.restart',
    description: 'Reinicia el bot. (Solo para el propietario)',
    public: false, // Asegura que solo el propietario pueda usarlo desde la lógica de index.js

    /**
     * Ejecuta el comando de reinicio.
     * @param {object} sock - El objeto socket de la conexión de WhatsApp.
     * @param {object} message - El objeto del mensaje recibido.
     */
    async run(sock, message) {
        // Doble verificación de seguridad, aunque index.js ya lo maneja.
        if (!isOwner(message)) {
            await sock.sendMessage(message.key.remoteJid, { text: '❌ Este comando es solo para el propietario del bot.' }, { quoted: message });
            return;
        }

        try {
            logger.warn('RESTART: Reinicio del bot solicitado por el propietario.');
            await sock.sendMessage(message.key.remoteJid, { text: '🤖 Reiniciando el bot ahora...' }, { quoted: message });

            // Se usa un pequeño retraso para dar tiempo a que el mensaje se envíe antes de cerrar el proceso.
            setTimeout(() => {
                process.exit(0); // Cierra el proceso. Nodemon o PM2 lo reiniciarán.
            }, 1000);

        } catch (error) {
            logger.error({ err: error }, 'Error durante el proceso de reinicio.');
            // Si algo falla (ej. el envío del mensaje), igual se intenta reiniciar.
            await sock.sendMessage(message.key.remoteJid, { text: 'Error al intentar reiniciar, forzando el cierre.' }, { quoted: message });
            setTimeout(() => {
                process.exit(1); // Salir con código de error.
            }, 500);
        }
    }
};