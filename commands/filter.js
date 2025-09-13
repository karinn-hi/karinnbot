const sharp = require('sharp');
const { Sticker, StickerTypes } = require('wa-sticker-formatter');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const logger = require('../utils/logger');
const ora = require('ora').default;
const boxen = require('boxen').default;
const chalk = require('chalk');
const { applyFilter } = require('../lib/filterProcessor');
const fs = require('fs'); // Added for font testing
const path = require('path'); // Added for font testing

module.exports = {
    name: '.fi',
    public: true,
    description: 'Aplica filtros a una imagen o prueba fuentes. Uso: .fi <filtro> | <texto> | [color] (en una imagen) O .filter fontest | <texto>',
    async run(sock, message, args) {
        const spinner = ora({
            text: chalk.cyan('Procesando comando...'),
            spinner: 'dots',
            color: 'cyan'
        }).start();

        try {
            // Universal command detection from caption or text message
            const messageContent = message.message.imageMessage?.caption || message.message.conversation || '';
            const lowerCaseContent = messageContent.trim().toLowerCase();
            
            let commandPrefix;
            if (lowerCaseContent.startsWith('.fi')) {
                commandPrefix = '.fi';
            } else if (lowerCaseContent.startsWith('.filter')) {
                commandPrefix = '.filter';
            } else {
                spinner.stop();
                return; // Not a command for this handler
            }

            const commandContent = messageContent.trim().substring(commandPrefix.length).trim();
            const parts = commandContent.split('|');
            const mainCommand = (parts[0] || '').trim().toLowerCase();

            // --- FONT TEST LOGIC ---
            if (mainCommand === 'fontest') {
                spinner.text = chalk.cyan('Creando sticker de prueba de fuente...');
                
                const texto = (parts[1] || 'Fuente de Prueba').trim();
                
                const fontsDir = './fonts';
                if (!fs.existsSync(fontsDir)) {
                    throw new Error(`La carpeta de fuentes '${fontsDir}' no existe.`);
                }

                const fontFiles = fs.readdirSync(fontsDir).filter(file => ['.ttf', '.otf'].includes(path.extname(file).toLowerCase()));

                if (fontFiles.length === 0) {
                    throw new Error(`No se encontraron fuentes (.ttf, .otf) en la carpeta '${fontsDir}'.`);
                }

                const randomFontFile = fontFiles[Math.floor(Math.random() * fontFiles.length)];
                const fontFamily = path.basename(randomFontFile, path.extname(randomFontFile)).replace(/[-_]/g, ' ');
                const fontPath = path.resolve(fontsDir, randomFontFile);

                const svgText = `
                <svg width="512" height="512">
                    <defs>
                        <style type="text/css">
                            @font-face {
                                font-family: "${fontFamily}";
                                src: url("file://${fontPath}");
                            }
                        </style>
                    </defs>
                    <rect width="100%" height="100%" fill="transparent"/>
                    <text x="50%" y="50%" dy=".35em" text-anchor="middle" style="font-family: '${fontFamily}'; font-size: 70px; fill: white; stroke: black; stroke-width: 3px; paint-order: stroke;">
                        ${texto}
                    </text>
                </svg>`;
                
                const imageBuffer = await sharp(Buffer.from(svgText)).webp({ quality: 100 }).toBuffer();

                const sticker = new Sticker(imageBuffer, {
                    pack: "BotKittie Fonts",
                    author: fontFamily,
                    type: StickerTypes.FULL,
                    categories: ["✨"],
                    id: `font-test-${Date.now()}`,
                    quality: 100
                });

                await sock.sendMessage(message.key.remoteJid, { sticker: await sticker.toBuffer() }, { quoted: message });
                spinner.succeed(`Sticker de prueba con la fuente '${fontFamily}' enviado!`);
                return;
            }

            // --- ORIGINAL IMAGE FILTER LOGIC ---
            if (!message.message.imageMessage) {
                spinner.stop();
                await sock.sendMessage(message.key.remoteJid, { text: "❌ Para usar filtros de imagen, envía el comando en el caption de una imagen. Para probar fuentes, usa `.filter fontest | tu texto`." }, { quoted: message });
                return;
            }
            
            spinner.text = chalk.cyan('Creando sticker con filtro y texto...');
            const mediaMessage = message;
            const filtro = mainCommand;
            const texto = (parts[1] || '').trim();
            const colorTexto = (parts[2] || 'orange').trim();

            const buffer = await downloadMediaMessage(mediaMessage, 'buffer');

            let imgSharp = sharp(buffer);
            const meta = await imgSharp.metadata();
            const size = Math.min(meta.width, meta.height);
            const left = Math.floor((meta.width - size) / 2);
            const top = Math.floor((meta.height - size) / 2);

            let processedSharp = imgSharp
                .extract({ left, top, width: size, height: size })
                .resize(512, 512);

            const filterChain = filtro.split('+').map(f => f.trim());
            for (const instruction of filterChain) {
                let filterName = instruction;
                let applyCount = 1;

                if (instruction.includes('*')) {
                    const [name, countStr] = instruction.split('*');
                    const count = parseInt(countStr, 10);
                    if (name.trim() && !isNaN(count) && count > 0) {
                        filterName = name.trim();
                        applyCount = Math.min(count, 10);
                    }
                }

                for (let i = 0; i < applyCount; i++) {
                    processedSharp = await applyFilter(processedSharp, filterName);
                }
            }

            const squareBuffer = await processedSharp.toBuffer();

            const WATERMARK_FIXED = 'karinn_icee';
            const customTextElement = texto ? `<text x='256' y='450' class='custom-text'>${texto.toUpperCase()}</text>` : '';
            const svgOverlay = `
            <svg width='512' height='512' xmlns='http://www.w3.org/2000/svg'>
              <style>
                .custom-text {
                  font-family: 'ITC Golden Type Std', 'Arial Black', sans-serif;
                  font-weight: 900;
                  font-size: 45px;
                  fill: ${colorTexto};
                  stroke: black;
                  stroke-width: 2px;
                  text-anchor: middle;
                }
                .watermark {
                  font-family: 'Montserrat', Arial, sans-serif;
                  font-weight: bold;
                  font-size: 40px;
                  fill: rgba(255, 255, 255, 1);
                  stroke: rgb(0, 0, 0);
                  stroke-width: 1.5px;
                  opacity: 100;
                  text-anchor: middle;
                }
              </style>
              ${customTextElement}
              <text x='493' y='40' class='watermark'>${WATERMARK_FIXED}</text>
            </svg>`;

            const composited = await sharp(squareBuffer)
                .composite([{ input: Buffer.from(svgOverlay), top: 0, left: 0 }])
                .webp({ quality: 100 })
                .toBuffer();

            const sticker = new Sticker(composited, {
                pack: "BotKittie Dev",
                author: "Karinn",
                type: StickerTypes.FULL,
                categories: ["😈", "🔥"],
                id: "kittie-bot",
                quality: 100
            });

            await sock.sendMessage(message.key.remoteJid, { sticker: await sticker.toBuffer() }, { quoted: message });
            await sock.sendMessage(message.key.remoteJid, { delete: message.key });
            spinner.succeed('Sticker con filtro y texto creado exitosamente!');
            logger.info({ jid: message.key.remoteJid }, 'Sticker con filtro y texto creado exitosamente.');

        } catch (error) {
            spinner.fail('Error en el comando .filter');
            logger.error({ err: error }, 'Error en el comando .filter');
            await sock.sendMessage(message.key.remoteJid, { text: `❌ Ups, algo se rompió. ${error.message}` }, { quoted: message });
        }
    }
};