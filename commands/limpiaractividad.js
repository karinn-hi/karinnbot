const fs = require('fs').promises;
const path = require('path');
const { isOwner } = require('../middlewares/ownerOnly');
const logger = require('../utils/logger');

module.exports = {
    name: '.limpiaractividad',
    description: 'Reinicia el registro de actividad a cero. (Solo para el propietario)',
    public: false,

    async run(sock, message) {
        if (!isOwner(message)) {
            await sock.sendMessage(message.key.remoteJid, { text: '❌ Este comando es solo para el propietario del bot.' }, { quoted: message });
            return;
        }

        const activityPath = path.join(__dirname, '..', 'activity.json');
        const backupPath = path.join(__dirname, '..', 'activity.json.bak');
        const emptyData = JSON.stringify({}, null, 2);

        try {
            await fs.writeFile(activityPath, emptyData);
            await fs.writeFile(backupPath, emptyData); // Limpiar también el backup

            logger.info('ACTIVITY: El registro de actividad y el backup han sido limpiados por el propietario.');
            await sock.sendMessage(message.key.remoteJid, { text: '✅ El registro de actividad y el backup han sido reiniciados a cero.' }, { quoted: message });
        } catch (error) {
            logger.error({ err: error }, 'Error al limpiar el registro de actividad.');
            await sock.sendMessage(message.key.remoteJid, { text: '❌ Ocurrió un error al intentar limpiar la actividad.' }, { quoted: message });
        }
    }
};
