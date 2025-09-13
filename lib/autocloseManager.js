const cron = require('node-cron');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

const AUTO_CLOSE_CONFIG_PATH = path.join(__dirname, '..', 'autoclose.json');

// Función para obtener la hora actual en formato HH:MM
function getCurrentTime() {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
}

async function checkSchedules(sock) {
    const currentTime = getCurrentTime();
    logger.debug(`[AutoClose] Verificando horarios a las ${currentTime}`);

    try {
        const configData = await fs.readFile(AUTO_CLOSE_CONFIG_PATH, 'utf8');
        const config = JSON.parse(configData);

        for (const groupId in config) {
            const schedule = config[groupId];

            // Lógica de cierre y apertura
            if (schedule.closeTime === currentTime) {
                try {
                    await sock.groupSettingUpdate(groupId, 'announcement');
                    logger.info(`[AutoClose] Grupo ${groupId} cerrado según horario.`);
                    await sock.sendMessage(groupId, { text: '🔒 Grupo cerrado automáticamente según el horario programado.' });
                } catch (e) {
                    logger.error(`[AutoClose] Fallo al cerrar ${groupId}. ¿El bot sigue siendo admin?`, e);
                }
            }

            if (schedule.openTime === currentTime) {
                try {
                    await sock.groupSettingUpdate(groupId, 'not_announcement');
                    logger.info(`[AutoClose] Grupo ${groupId} abierto según horario.`);
                    await sock.sendMessage(groupId, { text: '✅ Grupo abierto automáticamente según el horario programado.' });
                } catch (e) {
                    logger.error(`[AutoClose] Fallo al abrir ${groupId}. ¿El bot sigue siendo admin?`, e);
                }
            }
        }
    } catch (error) {
        if (error.code !== 'ENOENT') { // Ignorar si el archivo no existe
            logger.error('[AutoClose] Error al procesar los horarios:', error);
        }
    }
}

function init(sock) {
    logger.info('[AutoClose] Iniciando el servicio de cierre automático de grupos.');
    // Programar la tarea para que se ejecute cada minuto en la zona horaria de Argentina.
    cron.schedule('* * * * *', () => checkSchedules(sock), {
        scheduled: true,
        timezone: "America/Argentina/Buenos_Aires"
    });
}

module.exports = { init };
