const fs = require('fs');
const path = require('path');
const boxen = require('boxen').default;
const chalk = require('chalk');

module.exports = {
    name: '.fmenu',
    public: true,
    description: 'Muestra un menú con todas las fuentes disponibles para usar en los stickers.',
    async run(sock, message, args) {
        try {
            const fontsDir = './fonts';

            if (!fs.existsSync(fontsDir)) {
                await sock.sendMessage(message.key.remoteJid, { text: "❌ La carpeta de fuentes no existe. No se pueden listar las fuentes." }, { quoted: message });
                return;
            }

            const fontFiles = fs.readdirSync(fontsDir).filter(file => {
                const ext = path.extname(file).toLowerCase();
                return ext === '.ttf' || ext === '.otf';
            });

            if (fontFiles.length === 0) {
                await sock.sendMessage(message.key.remoteJid, { text: "😕 No se encontraron archivos de fuente en la carpeta /fonts." }, { quoted: message });
                return;
            }

            // Formatear los nombres de las fuentes para que sean más legibles
            const fontNames = fontFiles.map(file => {
                // Quita la extensión y reemplaza guiones/guiones bajos por espacios
                return path.basename(file, path.extname(file)).replace(/[-_]/g, ' ');
            });

            const header = '✨ Fuentes Disponibles ✨';
            const body = fontNames.map(name => `✒️ ${name}`).join('\n');
            const footer = '\nUsa cualquiera de estos nombres (o una parte) en el comando de sticker:\n.tk <filtro> | <texto> | <nombre de la fuente>';

            const menuMessage = `${header}\n\n${body}\n\n${footer}`;

            // Usar boxen para un look más atractivo en la consola
            const consoleMessage = boxen('Menú de fuentes enviado al usuario.', {
                padding: 1,
                margin: 1,
                borderStyle: 'round',
                borderColor: 'green',
                backgroundColor: '#1a2b3c'
            });
            console.log(consoleMessage);

            await sock.sendMessage(message.key.remoteJid, { text: menuMessage }, { quoted: message });

        } catch (error) {
            console.error('Error en el comando .fmenu:', error);
            await sock.sendMessage(message.key.remoteJid, { text: `❌ Ocurrió un error al generar el menú de fuentes.` }, { quoted: message });
        }
    }
};