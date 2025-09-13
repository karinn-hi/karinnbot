const fs = require('fs').promises;
const path = require('path');
const _ = require('lodash');
const logger = require('../utils/logger');

const ACTIVITY_FILE = path.join(__dirname, '..', 'activity.json');
const ACTIVITY_BACKUP_FILE = path.join(__dirname, '..', 'activity.json.bak');

let activityData = {}; // Caché en memoria
let isSaving = false;

// Función para inicializar el contador de un usuario si no existe
function initializeUser(groupId, userId) {
    if (!activityData[groupId]) {
        activityData[groupId] = {};
    }
    if (!activityData[groupId][userId]) {
        activityData[groupId][userId] = {
            messageCount: 0,
            lastMessageTimestamp: null,
            messages: [] // Array para guardar timestamps de mensajes
        };
    }
}

async function loadActivity() {
    try {
        const fileContent = await fs.readFile(ACTIVITY_FILE, 'utf8');
        activityData = JSON.parse(fileContent);
        logger.info('Actividad cargada desde activity.json');
    } catch (error) {
        if (error.code === 'ENOENT') {
            logger.warn('activity.json no encontrado. Se inicializará con datos vacíos.');
            activityData = {};
        } else {
            logger.error('Error al cargar activity.json. Intentando con backup...', { err: error });
            try {
                const backupContent = await fs.readFile(ACTIVITY_BACKUP_FILE, 'utf8');
                activityData = JSON.parse(backupContent);
                logger.info('Actividad cargada desde activity.json.bak');
            } catch (backupError) {
                logger.error('Error al cargar activity.json.bak. Se inicializará con datos vacíos.', { err: backupError });
                activityData = {};
            }
        }
    }
}

const saveActivityDebounced = _.debounce(async () => {
    if (isSaving) return;
    isSaving = true;
    try {
        // --- Purga de mensajes antiguos ---
        const sevenDaysAgo = new Date().getTime() - 7 * 24 * 60 * 60 * 1000;
        for (const groupId in activityData) {
            for (const userId in activityData[groupId]) {
                const user = activityData[groupId][userId];
                if (user.messages && Array.isArray(user.messages)) {
                    user.messages = user.messages.filter(ts => ts > sevenDaysAgo);
                }
            }
        }

        const dataToSave = JSON.stringify(activityData, null, 2);
        await fs.copyFile(ACTIVITY_FILE, ACTIVITY_BACKUP_FILE).catch(() => {});
        await fs.writeFile(ACTIVITY_FILE, dataToSave, 'utf8');
    } catch (error) {
        logger.error('Error al guardar activity.json', { err: error });
    } finally {
        isSaving = false;
    }
}, 5000);

function getActivity() {
    return activityData;
}

// --- Funciones de Economía ---

function addPoints(groupId, userId, amount = 1) {
    initializeUser(groupId, userId);
    activityData[groupId][userId].messageCount += amount;
    const now = new Date().getTime();
    activityData[groupId][userId].lastMessageTimestamp = now;
    // Si el array de mensajes no existe, inicialízalo
    if (!activityData[groupId][userId].messages) {
        activityData[groupId][userId].messages = [];
    }
    activityData[groupId][userId].messages.push(now);
    saveActivityDebounced();
}

function removePoints(groupId, userId, amount) {
    initializeUser(groupId, userId);
    if (activityData[groupId][userId].messageCount < amount) {
        return false; // No tiene suficientes puntos
    }
    activityData[groupId][userId].messageCount -= amount;
    saveActivityDebounced();
    return true; // Puntos restados con éxito
}

function getPoints(groupId, userId) {
    initializeUser(groupId, userId);
    return activityData[groupId][userId].messageCount;
}

async function setActivity(newData) {
    activityData = newData;
    await saveActivityDebounced.flush();
    logger.info('Actividad actualizada y guardada forzadamente.');
}

module.exports = {
    loadActivity,
    getActivity,
    addPoints, // Reemplaza a updateMessageCount
    removePoints,
    getPoints,
    setActivity,
    saveActivityDebounced
};
