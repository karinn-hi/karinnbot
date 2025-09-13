const fs = require('fs');
const path = require('path');
const { isOwner } = require('../middlewares/ownerOnly');
const logger = require('../utils/logger');

module.exports = {
    name: '.delacti',
    description: 'Reinicia el registro de actividad a cero. (Solo para el propietario)',
    public: false,

    /**
     * Ejecuta el comando para limpiar la actividad.
     * @param {object} sock - El objeto socket de la conexión de WhatsApp.
     * @param {object} message - El objeto del mensaje recibido.
     */
    async run(sock, message) {
        if (!isOwner(message)) {
            await sock.sendMessage(message.key.remoteJid, { text: '❌ Este comando es solo para el propietario del bot.' }, { quoted: message });
            return;
        }

        const activityPath = path.join(__dirname, '..', 'activity.json');

        try {
            fs.writeFileSync(activityPath, JSON.stringify({}, null, 2));
            logger.info('ACTIVITY: El registro de actividad ha sido limpiado por el propietario.');
            await sock.sendMessage(message.key.remoteJid, { text: '✅ El registro de actividad ha sido reiniciado a cero.' }, { quoted: message });
        } catch (error) {
            logger.error({ err: error }, 'Error al limpiar el registro de actividad.');
            await sock.sendMessage(message.key.remoteJid, { text: '❌ Ocurrió un error al intentar limpiar la actividad.' }, { quoted: message });
        }
    }
};
