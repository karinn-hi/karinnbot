const fs = require('fs');
const path = require('path');

module.exports = {
    name: '.chiste',
    description: 'Cuenta un chiste de la lista local.',
    public: true,
    async run(sock, msg, args) {
        try {
            const chistesPath = path.join(__dirname, '..', 'chistes.json');
            const chistesData = fs.readFileSync(chistesPath, 'utf8');
            const chistesJson = JSON.parse(chistesData);
            const chistes = chistesJson.chistes; // Acceder al array dentro del objeto
            
            const randomIndex = Math.floor(Math.random() * chistes.length);
            const randomJoke = chistes[randomIndex];
            
            await sock.sendMessage(msg.key.remoteJid, { text: randomJoke }, { quoted: msg });
        } catch (error) {
            console.error('Error al leer el archivo de chistes:', error);
            await sock.sendMessage(msg.key.remoteJid, { text: 'Hubo un error al buscar un chiste. Intenta de nuevo.' }, { quoted: msg });
        }
    },
};