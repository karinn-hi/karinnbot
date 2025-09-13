const fs = require('fs').promises;
const path = require('path');
const _ = require('lodash');
const logger = require('../utils/logger');

const MUTED_USERS_FILE = path.join(__dirname, '..', 'muted_users.json');

let mutedUsers = {}; // Caché en memoria: { jid: { unmuteTimestamp: <timestamp>, groupJid: <group_id> } }
let _sock; // Variable para almacenar el objeto sock

// Función para establecer el objeto sock
function setSock(sockInstance) {
    _sock = sockInstance;
}

// Función para cargar usuarios muteados desde el archivo
async function loadMutedUsers() {
    try {
        const fileContent = await fs.readFile(MUTED_USERS_FILE, 'utf8');
        mutedUsers = JSON.parse(fileContent);
        logger.info('Usuarios muteados cargados desde muted_users.json');
        // Limpiar usuarios expirados al cargar
        cleanExpiredMutes();
    } catch (error) {
        if (error.code === 'ENOENT') {
            logger.warn('muted_users.json no encontrado. Se inicializará con datos vacíos.');
            mutedUsers = {};
        } else {
            logger.error('Error al cargar muted_users.json. Se inicializará con datos vacíos.', { err: error });
            mutedUsers = {};
        }
    }
}

// Función para guardar usuarios muteados en el archivo (con debounce)
const saveMutedUsersDebounced = _.debounce(async () => {
    try {
        await fs.writeFile(MUTED_USERS_FILE, JSON.stringify(mutedUsers, null, 2), 'utf8');
        logger.info('Usuarios muteados guardados en muted_users.json');
    } catch (error) {
        logger.error('Error al guardar muted_users.json', { err: error });
    }
}, 3000); // Guarda cada 3 segundos si hay cambios

// Función para mutear un usuario
function muteUser(jid, durationInMinutes, groupJid) {
    const unmuteTimestamp = new Date().getTime() + (durationInMinutes * 60 * 1000);
    mutedUsers[jid] = { unmuteTimestamp, groupJid };
    saveMutedUsersDebounced();
    logger.info(`Usuario ${jid} muteado por ${durationInMinutes} minutos en ${groupJid}.`);
}

// Función para desmutear un usuario
async function unmuteUser(jid) {
    if (mutedUsers[jid]) {
        const { groupJid } = mutedUsers[jid];
        delete mutedUsers[jid];
        saveMutedUsersDebounced();
        logger.info(`Usuario ${jid} desmuteado.`);
        
        if (_sock && groupJid) {
            const userName = jid.split('@')[0];
            const message = `╭─⬣「 ✅ Usuario Desmuteado ✅ 」⬣\n│\n├ 💬 *Mensaje:* @${userName} ha sido desmuteado automáticamente.\n│\n╰─⬣「 *BotKittie Dev* 」⬣`;
            await _sock.sendMessage(groupJid, { text: message, mentions: [jid] });
        }
        return true;
    }
    return false;
}

// Función para verificar si un usuario está muteado
function isMuted(jid) {
    if (mutedUsers[jid]) {
        if (new Date().getTime() < mutedUsers[jid].unmuteTimestamp) {
            return true;
        } else {
            // Si el tiempo ha expirado, desmutearlo automáticamente
            unmuteUser(jid);
            return false;
        }
    }
    return false;
}

// Función para limpiar usuarios muteados expirados
async function cleanExpiredMutes() {
    const now = new Date().getTime();
    let cleaned = false;
    for (const jid in mutedUsers) {
        if (mutedUsers[jid].unmuteTimestamp <= now) {
            const { groupJid } = mutedUsers[jid];
            delete mutedUsers[jid];
            cleaned = true;
            logger.info(`Usuario ${jid} desmuteado automáticamente por expiración.`);

            if (_sock && groupJid) {
                const userName = jid.split('@')[0];
                const message = `╭─⬣「 ✅ Usuario Desmuteado ✅ 」⬣\n│\n├ 💬 *Mensaje:* @${userName} ha sido desmuteado automáticamente.\n│\n╰─⬣「 *BotKittie Dev* 」⬣`;
                await _sock.sendMessage(groupJid, { text: message, mentions: [jid] });
            }
        }
    }
    if (cleaned) {
        saveMutedUsersDebounced();
    }
}

// Iniciar el chequeo periódico de mutes expirados
setInterval(cleanExpiredMutes, 60 * 1000); // Chequea cada minuto

module.exports = {
    loadMutedUsers,
    muteUser,
    unmuteUser,
    isMuted,
    getMutedUsers: () => mutedUsers, // Para que los comandos puedan leer la lista
    setSock,
    saveMutedUsersDebounced // Exportar para forzar el guardado al apagar
};
