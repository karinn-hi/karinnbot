const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

const AUTO_CLOSE_CONFIG_PATH = path.join(__dirname, '..', 'autoclose.json');
const DEFAULT_SCHEDULE = { closeTime: "02:00", openTime: "09:00" };

// Helper function to validate HH:MM time format
const isValidTimeFormat = (time) => /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);

module.exports = {
    name: '.close',
    description: 'Configura el horario de cierre y apertura automática del grupo.',
    run: async (sock, message, args) => {
        const { remoteJid, participant } = message.key;

        // 1. Group and Admin Check
        if (!remoteJid.endsWith('@g.us')) {
            return sock.sendMessage(remoteJid, { text: 'Este comando solo funciona en grupos.' }, { quoted: message });
        }

        try {
            const groupMetadata = await sock.groupMetadata(remoteJid);
            const admins = groupMetadata.participants.filter(p => p.admin !== null).map(p => p.id);
            if (!admins.includes(participant)) {
                return sock.sendMessage(remoteJid, { text: 'Este comando es solo para administradores.' }, { quoted: message });
            }

            const [arg1, arg2] = args;

            const configData = await fs.readFile(AUTO_CLOSE_CONFIG_PATH, 'utf8');
            const config = JSON.parse(configData);
            let responseMessage;

            if (arg1 && arg1.toLowerCase() === 'off') {
                // --- Desactivar ---
                if (config[remoteJid]) {
                    delete config[remoteJid];
                    responseMessage = '✅ El cierre automático ha sido desactivado para este grupo.';
                } else {
                    responseMessage = 'ℹ️ El cierre automático ya estaba desactivado.';
                }
            } else if (arg1 && arg1.toLowerCase() === 'default') {
                // --- Usar por defecto ---
                config[remoteJid] = DEFAULT_SCHEDULE;
                responseMessage = `✅ Horario automático configurado por defecto.\nCierre: ${DEFAULT_SCHEDULE.closeTime} | Apertura: ${DEFAULT_SCHEDULE.openTime}`;
            } else if (arg1 && arg2 && isValidTimeFormat(arg1) && isValidTimeFormat(arg2)) {
                // --- Usar horario personalizado ---
                config[remoteJid] = { closeTime: arg1, openTime: arg2 };
                responseMessage = `✅ Horario automático personalizado configurado.\nCierre: ${arg1} | Apertura: ${arg2}`;
            } else {
                // --- Argumentos inválidos ---
                responseMessage = `*Comando .close - Ayuda*\n\nUse el comando para configurar el cierre y apertura automática del grupo.\n\n*Opciones:*
1️⃣ *.close "HH:MM" "HH:MM"*
   Define un horario personalizado.
   Ej: ".close "02:00" "09:00"

2️⃣ *.close default*
   Usa el horario por defecto (Cierre 2 AM, Apertura 9 AM).

3️⃣ *.close off*
   Desactiva el cierre automático.`;
            }

            await fs.writeFile(AUTO_CLOSE_CONFIG_PATH, JSON.stringify(config, null, 2));
            await sock.sendMessage(remoteJid, { text: responseMessage }, { quoted: message });

        } catch (error) {
            logger.error('Error en el comando .close:', error);
            await sock.sendMessage(remoteJid, { text: 'Ocurrió un error al configurar el horario.' }, { quoted: message });
        }
    },
};
