const { checkAndHandleAntiLink } = require('./middlewares/antiLink');

// --- Mock de Baileys ---
// Simulamos las funciones y objetos que Baileys usaría.
const mockSock = {
    user: {
        id: '123456789:0@s.whatsapp.net' // ID del bot
    },
    groupMetadata: async (jid) => {
        console.log(`[SIM] sock.groupMetadata llamado para ${jid}`);
        if (jid === 'group-with-bot-admin@g.us') {
            return {
                id: jid,
                subject: 'Grupo de Prueba (Bot es Admin)',
                participants: [
                    { id: '123456789@s.whatsapp.net', admin: 'admin' }, // Bot
                    { id: 'admin-user@s.whatsapp.net', admin: 'admin' },
                    { id: 'regular-user@s.whatsapp.net', admin: null },
                    { id: 'owner-user@s.whatsapp.net', admin: null }
                ]
            };
        }
        if (jid === 'group-without-bot-admin@g.us') {
            return {
                id: jid,
                subject: 'Grupo de Prueba (Bot NO es Admin)',
                participants: [
                    { id: '123456789@s.whatsapp.net', admin: null }, // Bot (no admin)
                    { id: 'admin-user@s.whatsapp.net', admin: 'admin' },
                    { id: 'regular-user@s.whatsapp.net', admin: null }
                ]
            };
        }
        return { participants: [] };
    },
    groupParticipantsUpdate: async (jid, participants, action) => {
        console.log(`[ACCIÓN] sock.groupParticipantsUpdate llamado: { jid: '${jid}', participants: ['${participants.join(', ')}'], action: '${action}' }`);
    },
    sendMessage: async (jid, message) => {
        if (message.delete) {
            console.log(`[ACCIÓN] sock.sendMessage (delete) llamado para el mensaje ${message.delete.id} en ${jid}`);
        } else {
            console.log(`[ACCIÓN] sock.sendMessage llamado en ${jid} con texto: "${message.text}"`);
        }
    }
};

// --- Mock de Mensajes ---
const createMockMessage = (remoteJid, participant, text) => ({
    key: {
        remoteJid,
        participant,
        id: 'MSG_ID_' + Math.random(),
        fromMe: false
    },
    message: {
        conversation: text
    }
});

// --- Tests ---
async function runTests() {
    console.log('--- INICIO DE LA SIMULACIÓN ANTI-LINK ---');

    // Test 1: Usuario normal envía un link en un grupo donde el bot es admin.
    // Resultado esperado: El usuario es expulsado y el mensaje eliminado.
    console.log('\n--- Test 1: Usuario normal envía link (Bot es Admin) ---');
    const message1 = createMockMessage(
        'group-with-bot-admin@g.us',
        'regular-user@s.whatsapp.net',
        'Hola! Únanse a mi grupo: https://chat.whatsapp.com/INVITE123456789'
    );
    await checkAndHandleAntiLink(mockSock, message1);
    console.log('--- Fin Test 1 ---');

    // Test 2: Admin del grupo envía un link.
    // Resultado esperado: No se toma ninguna acción.
    console.log('\n--- Test 2: Admin del grupo envía link ---');
    const message2 = createMockMessage(
        'group-with-bot-admin@g.us',
        'admin-user@s.whatsapp.net',
        'Admin compartiendo link: https://chat.whatsapp.com/INVITE123456789'
    );
    await checkAndHandleAntiLink(mockSock, message2);
    console.log('--- Fin Test 2 ---');

    // Test 3: Usuario normal envía un link en un grupo donde el bot NO es admin.
    // Resultado esperado: No se toma ninguna acción.
    console.log('\n--- Test 3: Usuario normal envía link (Bot NO es Admin) ---');
    const message3 = createMockMessage(
        'group-without-bot-admin@g.us',
        'regular-user@s.whatsapp.net',
        'Link en grupo sin bot admin: https://chat.whatsapp.com/INVITE123456789'
    );
    await checkAndHandleAntiLink(mockSock, message3);
    console.log('--- Fin Test 3 ---');

    // Test 4: Usuario normal envía un mensaje sin link.
    // Resultado esperado: No se toma ninguna acción.
    console.log('\n--- Test 4: Mensaje normal sin link ---');
    const message4 = createMockMessage(
        'group-with-bot-admin@g.us',
        'regular-user@s.whatsapp.net',
        'Este es un mensaje normal.'
    );
    await checkAndHandleAntiLink(mockSock, message4);
    console.log('--- Fin Test 4 ---');

    // Test 5: El "dueño" del bot envía un link.
    // Resultado esperado: No se toma ninguna acción.
    console.log('\n--- Test 5: Dueño del bot envía link ---');
    // Asumimos que 'owner-user@s.whatsapp.net' está en tu .env como OWNER_ID
    process.env.OWNER_ID = 'owner-user@s.whatsapp.net';
    const message5 = createMockMessage(
        'group-with-bot-admin@g.us',
        'owner-user@s.whatsapp.net',
        'El dueño puede enviar links: https://chat.whatsapp.com/INVITE123456789'
    );
    await checkAndHandleAntiLink(mockSock, message5);
    console.log('--- Fin Test 5 ---');

    console.log('\n--- FIN DE LA SIMULACIÓN ---');
}

runTests();