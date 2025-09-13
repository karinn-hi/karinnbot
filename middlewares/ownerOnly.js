const fs = require('fs');
require('dotenv').config();

// Cargar owners desde .env manualmente si process.env.OWNER_NUMBER está vacío
let ownerNumbers = [];
if (process.env.OWNER_NUMBER && process.env.OWNER_NUMBER.trim() !== '') {
  ownerNumbers = process.env.OWNER_NUMBER.split(',').map(jid => jid.trim().toLowerCase().split('@')[0].split(':')[0]);
}

/**
 * Verifica si el mensaje fue enviado por el dueño del bot.
 * @param {import('@whiskeysockets/baileys').WAMessage} message - El objeto del mensaje.
 * @returns {boolean} - True si es el dueño, de lo contrario false.
 */
function isOwner(message) {
    // En grupos, el participante real está en participant
    let authorJid = (message.key.participant || message.participant || '');
    // En privados, es el remoteJid
    if (!authorJid) authorJid = message.key.remoteJid || '';
    
    // Normalizar el JID del autor a solo el número de teléfono
    const authorNumber = authorJid.toLowerCase().split('@')[0].split(':')[0];

    // DEBUG: loguear para ver qué llega
    console.log('DEBUG: authorNumber:', authorNumber);
    console.log('DEBUG: ownerNumbers:', ownerNumbers);
    
    return ownerNumbers.includes(authorNumber);
}

module.exports = { isOwner };