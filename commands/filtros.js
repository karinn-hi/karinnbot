module.exports = {
    name: '.filtros',
    description: 'Muestra todos los filtros de imagen disponibles para .de e .ia.',
    async run(sock, messageInfo, args) {
        const botName = sock.user.name || 'BotKittie Dev';
        let sentLoadingMessage; // Declare sentLoadingMessage here

        try {
            // 1. Send typing indicator
            await sock.sendPresenceUpdate('composing', messageInfo.key.remoteJid);

            // 2. React to the original message with a processing emoji
            await sock.sendMessage(messageInfo.key.remoteJid, { react: { text: '⏳', key: messageInfo.key } });

            // Send initial loading message
            const loadingMessage = `╭─⬣「 *Cargando Filtros...* 」⬣
│
├ ⏳ Por favor, espera un momento.
│
╰─⬣「 *${botName}* 」⬣`;
            sentLoadingMessage = await sock.sendMessage(messageInfo.key.remoteJid, { text: loadingMessage }, { quoted: messageInfo });

            const creator = 'X/Karinn_icee';

            const filtersMessage = `╭─⬣「 *Menú de Filtros* 」⬣
│
├ 🤖 *Bot:* ${botName}
├ 👑 *Creador:* ${creator}
├ 💡 *Uso:* .fi <filtro> | <texto> | [color]
│
├─⬣「 *Filtros de Color* 」⬣
│
│ • bw / grayscale: Convierte la imagen a blanco y negro.
│ • sepia(v): Aplica un tono sepia clásico. (v=0.1 a 2.0)
│ • brillo / bright(v): Ajusta el brillo. (v=0.5 a 3.0)
│ • contraste / contrast(v): Ajusta el contraste. (v=0.5 a 2.0)
│ • saturar(v): Aumenta la saturación. (v=1.0 a 3.0)
│ • desaturar(v): Reduce la saturación. (v=0.0 a 1.0)
│ • hue(v): Rota los colores de la imagen. (v=0 a 360)
│ • invert / negativo: Invierte los colores de la imagen.
│ • solarize(v): Efecto de sobreexposición. (v=0 a 255)
│ • gamma(v): Ajusta la corrección gamma. (v=1.0 a 3.0)
│ • vintage: Tono sepia y modulación de color estilo antiguo.
│ • cold: Tinte azulado frío.
│ • warm: Tinte anaranjado cálido.
│ • red: Tinte rojo.
│ • green: Tinte verde.
│ • blue: Tinte azul.
│
├─⬣「 *Filtros de Efecto* 」⬣
│
│ • blur(v): Aplica un desenfoque. (v=0.3 a 100)
│ • sharpen(v): Aumenta la nitidez. (v=0.5 a 10.0)
│ • pixel(v): Pixela la imagen. (v=2 a 64)
│ • edge: Detecta y resalta los bordes.
│ • emboss: Efecto de relieve en la imagen.
│
├─⬣「 *Filtros de Forma y Marco* 」⬣
│
│ • mirror: Refleja la imagen horizontalmente.
│ • flip: Refleja la imagen verticalmente.
│ • rotate(v): Rota la imagen. (v=grados, ej: 90)
│ • frame(v): Añade un marco de color. (v=10 a 100)
│ • crop(v): Recorta la imagen desde el centro. (v=128 a 512)
│
├─⬣「 *Filtros Estéticos* 」⬣
│
│ • kawaii-saturado: Filtro rosa pastel y alta saturación.
│ • zorra-saturada: Tono rojizo, alto contraste y saturación.
│ • glow-saturation: Efecto de brillo suave y saturado.
│ • makima-red: Tinte rojo intenso estilo Makima.
│ • vhs-porno: Estilo VHS retro con tonos rosados.
│ • soft-saturated: Saturación suave con tinte rosado.
│ • saturacion-vaporwave: Estética Vaporwave con tonos neón.
│ • wet-glow-saturation: Efecto de brillo húmedo y saturado.
│ • chaos-saturation: Saturación y contraste muy elevados.
│ • saturation-burn: Tinte anaranjado y alta saturación.
│ • cum-saturation: Tinte blanco suave y brillo.
│ • glitch-rgb: Efecto de distorsión de canales RGB.
│ • selective-saturation(v): Ajusta la saturación general. (v=0.1 a 1.0)
│ • metallic-gloss: Efecto de metal brillante en blanco y negro.
│ • femboy-noir-saturado: Blanco y negro con tinte rosa y contraste.
│ • super-saturacion: Nivel de saturación extremadamente alto.
│
├─⬣「 *🎨 Filtros Anime 🎨* 」⬣
│
│ • anime-outline: Contorno negro estilo anime.
│ • vibrant-anime: Colores vivos y nítidos.
│ • ghibli-pastel: Tonos pastel y suaves estilo Ghibli.
│ • manga-dots: Trama de puntos de semitono estilo manga.
│ • 90s-anime: Tinte sepia y grano de película de los 90.
│ • cyberpunk-neon: Colores neón y estética cyberpunk.
│ • isekai-fantasy: Colores brillantes y un toque de fantasía.
│ • magic-aura: Añade un aura mágica y brillante.
│ • lens-flare: Simula un destello de lente.
│ • speed-lines: Añade líneas de velocidad radiales.
│ • cel-shade: Posteriza la imagen para un look de "cel shading".
│ • dark-abyss: Tonos oscuros y morados de abismo.
│ • shojo-sparkle: Añade destellos y brillos estilo shojo.
│ • watercolor-anime: Simula un acabado de acuarela.
│
├─⬣「 *🖌️ Colorización de Manga 🖌️* 」⬣
│
│ • manga_classic: Tonos sepia para un look de manga clásico.
│ • manga_sunset: Gradiente de atardecer (naranja, amarillo).
│ • manga_neon: Gradiente de neón (azul, rosa).
│ • manga_ocean: Gradiente de océano (azul, turquesa).
│ • manga_fire: Gradiente de fuego (rojo, naranja, amarillo).
│ • manga_forest: Gradiente de bosque (verde, marrón).
│ • manga_retro: Gradiente de colores retro.
│
├─⬣「 *💥 Tono Dual (Manga) 💥* 」⬣
│
│ • manga_ember: Tono dual en blanco y negro con rojo.
│ • manga_abyss: Tono dual en blanco y negro con azul.
│
├─⬣「 *📜 Textura (Manga) 📜* 」⬣
│
│ • manga_paper: Superpone una textura de papel.
│ • manga_halftone: Superpone una trama de semitonos.
│
├─⬣「 *✍️ Estilo Dibujo (Manga) ✍️* 」⬣
│
│ • manga_sketch: Convierte la imagen en un boceto.
│ • manga_ink: Alto contraste para un look de tinta.
│
├─⬣「 *✨ Ambiente y Efectos (Manga) ✨* 」⬣
│
│ • manga_rain: Añade un efecto de lluvia.
│ • manga_embers: Añade partículas de brasas o cenizas.
│
├─⬣「 *🎨 Arte Gráfico (Manga) 🎨* 」⬣
│
│ • manga_glitch: Efecto de distorsión y glitch.
│ • manga_screenprint: Simula una serigrafía a un color.
│
├─⬣「 *Colores de Texto para .fi* 」⬣
│
│ • Podés usar nombres de color (ej: red, blue, green).
│ • Códigos hexadecimales (ej: #FF0000 para rojo).
│ • Valores RGB (ej: rgb(255,0,0) para rojo).
│
╰─⬣「 *${botName}* 」⬣`;

            // Edit the loading message with the final filters menu
            await sock.sendMessage(messageInfo.key.remoteJid, { text: filtersMessage, edit: sentLoadingMessage.key });

            // 3. Change reaction to success emoji
            await sock.sendMessage(messageInfo.key.remoteJid, { react: { text: '✅', key: messageInfo.key } });

        } catch (error) {
            logger.error({ err: error }, 'Error en el comando .filtros:');
            const errorMessage = `╭─⬣「 ❌ Error ❌ 」⬣
│
├ 💬 *Mensaje:* Ocurrió un error al generar el menú de filtros.
│
╰─⬣「 *${botName}* 」⬣`;
            // Ensure sentLoadingMessage is defined before trying to edit
            if (sentLoadingMessage) {
                await sock.sendMessage(messageInfo.key.remoteJid, { text: errorMessage, edit: sentLoadingMessage.key });
            } else {
                await sock.sendMessage(messageInfo.key.remoteJid, { text: errorMessage }, { quoted: messageInfo });
            }
            // Change reaction to error emoji
            await sock.sendMessage(messageInfo.key.remoteJid, { react: { text: '❌', key: messageInfo.key } });
        } finally {
            // Always set presence back to available
            await sock.sendPresenceUpdate('available', messageInfo.key.remoteJid);
        }
    }
};