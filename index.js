require('dotenv').config();
const showWelcomeMessage = require('./welcome.js');
const chalk = require('chalk');


const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
const path = require('path');
const qrcode = require('qrcode-terminal');
const { Boom } = require('@hapi/boom');

// Importar managers
const activityManager = require('./lib/activityManager');
const muteManager = require('./lib/muteManager');
const autocloseManager = require('./lib/autocloseManager'); // <-- AÑADIDO

// Regex para detectar enlaces de invitación de grupo de WhatsApp
const groupInviteLinkRegex = /(?:https?:\/\/)?(?:www\.)?(?:chat\.)?whatsapp\.com\/(?:invite\/)?([a-zA-Z0-9_-]{22,})/i;

// --- Memoria a Corto Plazo para el comando .resumen ---
const chatHistory = {};
const HISTORY_LIMIT = 100; // Guardar los últimos 100 mensajes por grupo

// Importar utilidades y middlewares
const logger = require('./utils/logger');
const { isOwner } = require('./middlewares/ownerOnly');
const { checkAntiSpam } = require('./middlewares/antiSpam');
const { checkAndHandleAntiLink } = require('./middlewares/antiLink.js');

const commands = new Map();
const commandPrefix = '.';

// Memoria temporal para imágenes recientes por usuario
const lastImageByUser = new Map();

const processedMessages = new Set();

// Anti-spam mechanism


// Cargar comandos dinámicamente
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));


for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    try {
        const command = require(filePath);
        if ('name' in command && 'run' in command) {
            commands.set(command.name, command);
            logger.info(`[DEBUG] Comando cargado: ${command.name} desde ${file}`);
        } else {
            logger.warn(`[DEBUG] El archivo ${file} en ${filePath} no es un módulo de comando válido (falta 'name' o 'run').`);
        }
    } catch (error) {
        logger.error(`[DEBUG] Error al cargar el comando ${file}: ${error.message}`, { stack: error.stack });
    }
}

logger.info('');
logger.info('--- Todos los Comandos Cargados ---');
logger.info('');

if (commands.size === 0) {
    logger.fatal('¡¡¡ERROR CRÍTICO: NO SE CARGÓ NINGÚN COMANDO!!!');
    logger.fatal('El bot no puede funcionar sin comandos. Esto suele deberse a un error de sintaxis en `index.js` o en la estructura de la carpeta `commands`.');
    logger.fatal('Por favor, revisa los logs de arranque por encima de este mensaje para encontrar el error original.');
    process.exit(1); // Detiene el bot si no hay comandos.
}

async function startBot() {
    logger.info('Iniciando autenticación de Baileys...');
    const { state, saveCreds } = await useMultiFileAuthState(process.env.SESSION_PATH);
    logger.info('Autenticación de Baileys completada. Obteniendo versión...');
    const { version, isLatest } = await fetchLatestBaileysVersion();
        logger.info(`Usando Baileys v${version.join('.')}, ¿es la última?: ${isLatest}`);

    logger.info('Creando instancia de WhatsApp Socket...');
    const sock = makeWASocket({
        version,
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })),
        },
        printQRInTerminal: true,
        logger: pino({ level: 'silent' }), // Cambiado a 'silent' para suprimir todos los logs de Baileys
        browser: ['MiBot', 'Chrome', '1.0.0']
    });
    logger.info('Instancia de WhatsApp Socket creada. Configurando listeners de eventos...');

    // Pasar el objeto sock al muteManager
    muteManager.setSock(sock);

    sock.ev.on('connection.update', async (update) => {
        logger.info('Evento connection.update recibido');
        const { connection, lastDisconnect, qr } = update;
        if (qr) {
            logger.info('QR generado. Escanéalo con tu teléfono.');
            qrcode.generate(qr, { small: true });
        }
        if (connection === 'close') {
            logger.info('Conexión cerrada');
            const shouldReconnect = (lastDisconnect.error instanceof Boom) && lastDisconnect.error.output.statusCode !== DisconnectReason.loggedOut;
            logger.error(`Conexión cerrada por: ${lastDisconnect.error}, reconectando: ${shouldReconnect}`);
            if (shouldReconnect) {
                logger.info('Reconectando...');
                startBot();
            }
        } else if (connection === 'open') {
            logger.info('');
            logger.info('--- Conexión Abierta y Bot Operativo ---');
            logger.info('');
            logger.info('Contadores de spam reiniciados debido a la conexión/reconexión.');

            // Cargar la actividad al inicio
            await activityManager.loadActivity();
            // Cargar usuarios muteados al inicio
            await muteManager.loadMutedUsers();
            
            // Iniciar el manejador de auto-cierre
            autocloseManager.init(sock); // <-- AÑADIDO
        }
    });

    sock.ev.on('creds.update', saveCreds);
    logger.info('Listener de creds.update configurado');

    // Manejador de eventos para participantes del grupo (bienvenida automática)
    sock.ev.on('group-participants.update', async (anu) => {
        const { id, participants, action } = anu;
        const botName = sock.user.name || 'BotKittie Dev';

        if (action === 'add') {
            for (let participant of participants) {
                const welcomeMessage = `¡Bienvenido/a al grupo, @${participant.split('@')[0]}!`;
                await sock.sendMessage(id, { text: welcomeMessage, mentions: [participant] });
            }
        }
    });

    sock.ev.on('messages.upsert', async (m) => {
        try {
            const messageInfo = m.messages[0];
            if (!messageInfo.message || messageInfo.key.fromMe) return;

            // --- Marcar como leído ---
            await sock.readMessages([messageInfo.key]);

            const sender = messageInfo.key.remoteJid;
            const participant = messageInfo.key.participant || messageInfo.key.remoteJid;
            const messageContent = messageInfo.message.ephemeralMessage?.message?.extendedTextMessage?.text || messageInfo.message.conversation || messageInfo.message.extendedTextMessage?.text || messageInfo.message.imageMessage?.caption || '';

            // --- Lógica de Memoria a Corto Plazo ---
            if (sender.endsWith('@g.us') && messageContent) {
                if (!chatHistory[sender]) {
                    chatHistory[sender] = [];
                }
                const formattedMessage = `${messageInfo.pushName || 'Usuario'}: ${messageContent}`;
                chatHistory[sender].push(formattedMessage);
                if (chatHistory[sender].length > HISTORY_LIMIT) {
                    chatHistory[sender].shift(); // Mantiene la lista con los últimos 100 mensajes
                }
            }

            // --- Sistema de Conteo de Actividad (solo para grupos) ---
            if (sender.endsWith('@g.us')) {
                const groupId = sender;
                const userIdActivity = participant;
                if (userIdActivity) {
                    activityManager.addPoints(groupId, userIdActivity, 1);
                }
            }

            // --- Anti-Link Logic ---
            await checkAndHandleAntiLink(sock, messageInfo);

            // --- Anti-Spam Logic ---
            if (await checkAntiSpam(sock, messageInfo)) {
                logger.warn(`Spam detectado para ${participant} en ${sender}. El middleware anti-spam ya ha actuado.`);
                return;
            }

            // --- Mute Logic ---
            if (muteManager.isMuted(participant)) {
                logger.info(`Usuario ${participant} está muteado. Eliminando mensaje.`);
                await sock.sendMessage(sender, { delete: messageInfo.key });
                return;
            }

            const chatType = sender.endsWith('@g.us') ? 'Grupo' : 'Privado';
            logger.info(chalk.cyan.bold(`
--- Mensaje Recibido ---
Tipo de Chat: ${chatType}
De: ${messageInfo.pushName || participant} (${participant})
En: ${sender}
Contenido: ${messageContent}
------------------------
`));

            const commandNameFromContent = messageContent.startsWith(commandPrefix) ? messageContent.slice(commandPrefix.length).trim().split(/ +/).shift().toLowerCase() : '';
            const fullCommandNameFromContent = commandNameFromContent ? commandPrefix + commandNameFromContent : '';
            const commandFromContent = commands.get(fullCommandNameFromContent);

            // --- FILTRO DE COMANDOS: Públicos o solo para el dueño ---
            if (commandFromContent) {
                if (!commandFromContent.public && !isOwner(messageInfo)) {
                    logger.warn(`Comando privado '${fullCommandNameFromContent}' ignorado para el usuario no-dueño.`, { sender });
                    return;
                }
            } else if (messageContent.startsWith(commandPrefix)) {
                logger.info(`Comando desconocido '${fullCommandNameFromContent}' ignorado.`);
                return;
            } else if (!isOwner(messageInfo)) {
                return;
            }

            const statePath = path.join(__dirname, 'bot_state.json');
            let currentState = {};
            try {
                if (fs.existsSync(statePath)) {
                    currentState = JSON.parse(await fs.promises.readFile(statePath, 'utf8'));
                }
            } catch (e) {
                logger.error('Error al leer bot_state.json, usando estado vacío.', { err: e });
                currentState = {}; // Usar estado vacío si hay un error
            }

            
            // Guardar la última imagen recibida por usuario
            if (messageInfo.message.imageMessage) {
                lastImageByUser.set(sender, {
                    key: messageInfo.key,
                    message: { imageMessage: messageInfo.message.imageMessage }
                });
            }

            // Si el mensaje es '.de' y hay una imagen reciente, procesar como sticker
            if (messageContent.trim().toLowerCase() === '.de' && lastImageByUser.has(sender)) {
                const deCommand = commands.get('.de');
                if (deCommand) {
                    const imageMsg = lastImageByUser.get(sender);
                    await deCommand.run(sock, imageMsg, []);
                    lastImageByUser.delete(sender); // Limpiar después de usar
                    return;
                }
            }

            // --- NUEVO: Si el mensaje es imagen o sticker y contiene '.de' en el texto, procesar como sticker ---
            const isImage = !!messageInfo.message.imageMessage;
            const isSticker = !!messageInfo.message.stickerMessage;
            const hasDeCommand = messageContent.trim().toLowerCase() === '.de';
            if ((isImage || isSticker) && hasDeCommand) {
                const deCommand = commands.get('.de');
                if (deCommand) {
                    await deCommand.run(sock, messageInfo, []);
                    return;
                }
            }

            // --- LÓGICA UNIFICADA PARA COMANDOS EN CAPTION ---
            const caption = messageInfo.message.imageMessage?.caption?.trim() || '';
            if (caption.startsWith(commandPrefix)) {
                const args = caption.slice(commandPrefix.length).trim().split(/ +/);
                const commandName = args.shift().toLowerCase();
                const fullCommandName = commandPrefix + commandName;
                const command = commands.get(fullCommandName);

                // Ejecutar solo si es un comando que funciona con imágenes
                if (command && (command.name === '.dee' || command.name === '.deet' || command.name === '.s' || command.name === '.de')) {
                    try {
                        logger.info('Ejecutando comando desde caption', { command: fullCommandName, user: sender });
                        await command.run(sock, messageInfo, args);
                        return; // Detener la ejecución para no procesar dos veces
                    } catch (error) {
                        logger.error('Error ejecutando el comando desde caption', { err: error, command: fullCommandName });
                        await sock.sendMessage(sender, { text: `Ocurrió un error con *${fullCommandName}* en el caption.` }, { quoted: messageInfo });
                        return;
                    }
                }
            }

            // --- LÓGICA DE COMANDOS EN TEXTO ---
            if (!messageContent.startsWith(commandPrefix)) return;

            const args = messageContent.slice(commandPrefix.length).trim().split(/ +/);
            const commandName = args.shift().toLowerCase();
            const fullCommandName = commandPrefix + commandName;

            const command = commands.get(fullCommandName);
            if (!command) {
                logger.info(`Comando desconocido '${fullCommandName}' ignorado.`);
                return;
            }

            

            try {
                logger.info('Ejecutando comando', { command: fullCommandName, user: sender });
                await command.run(sock, messageInfo, args, chatHistory);
            } catch (error) {
                logger.error({ command: fullCommandName, err: error, stack: error.stack }, 'Error ejecutando el comando');
                await sock.sendMessage(sender, { text: `Ocurrió un error al ejecutar el comando *${fullCommandName}*.` }, { quoted: messageInfo });
            }
        } catch (error) {
            logger.error('Error no manejado en messages.upsert:', { err: error });
        }
    });
}

// Iniciar el bot y manejar errores globales
startBot().catch(err => {
    logger.fatal('Error fatal al iniciar el bot', { err });
});

// Manejo de errores no capturados para evitar que el bot se caiga
process.on('uncaughtException', (err) => {
    logger.fatal('Excepción no capturada', { err });
});

process.on('unhandledRejection', (reason, promise) => {
    logger.fatal('Rechazo de promesa no manejado', { reason, promise });
});

// Asegurarse de guardar la actividad al cerrar el bot
process.on('beforeExit', async (code) => {
    logger.info(`El proceso está a punto de salir con código: ${code}. Guardando actividad y usuarios muteados pendientes...`);
    await activityManager.saveActivityDebounced.flush();
    await muteManager.saveMutedUsersDebounced.flush();
    logger.info('Actividad y usuarios muteados guardados antes de salir.');
});

process.on('SIGINT', async () => {
    logger.info('SIGINT recibido. Guardando actividad y usuarios muteados y cerrando...');
    await activityManager.saveActivityDebounced.flush();
    await muteManager.saveMutedUsersDebounced.flush();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    logger.info('SIGTERM recibido. Guardando actividad y usuarios muteados y cerrando...');
    await activityManager.saveActivityDebounced.flush();
    await muteManager.saveMutedUsersDebounced.flush();
    process.exit(0);
});

showWelcomeMessage();