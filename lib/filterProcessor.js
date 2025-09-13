const sharp = require('sharp');

// Helper function to render SVG to a buffer with specific dimensions
async function renderSvgToBuffer(svgString, width, height) {
    return sharp(Buffer.from(svgString))
        .resize(width, height)
        .png() // Render as PNG to get a buffer
        .toBuffer();
}

/**
 * Aplica un filtro a una imagen usando sharp.
 * @param {sharp.Sharp} imgSharp - La instancia de sharp con la imagen cargada.
 * @param {string} filtro - El nombre del filtro a aplicar.
 * @param {object} params - Un objeto con parámetros para los filtros.
 * @returns {sharp.Sharp} - La instancia de sharp con el filtro aplicado.
 */
async function applyFilter(imgSharp, filtro, params = {}) {
    switch (filtro) {
        // --- Filtros con Parámetros ---
        case 'blur':
            // Valor entre 0.3 y 100. Por defecto 5.
            const blurValue = Math.min(Math.max(parseFloat(params.value) || 5, 0.3), 100);
            return imgSharp.blur(blurValue);
        case 'pixel':
            // Valor entre 2 y 64. Por defecto 16.
            const pixelValue = Math.min(Math.max(parseInt(params.value, 10) || 16, 2), 64);
            return imgSharp.resize(pixelValue, pixelValue, { kernel: sharp.kernel.nearest }).resize(512, 512, { kernel: sharp.kernel.nearest });
        case 'rotate':
            const angle = parseInt(params.value, 10) || 90; // Por defecto 90 grados
            return imgSharp.rotate(angle);

        // --- Filtros Originales (sin cambios) ---
        case 'bw': case 'grayscale': return imgSharp.grayscale();
        case 'sepia':
            // Valor de saturación entre 0.1 y 2.0. Por defecto 0.5.
            const sepiaSaturation = Math.min(Math.max(parseFloat(params.value) || 0.5, 0.1), 2.0);
            return imgSharp.modulate({ saturation: sepiaSaturation, hue: 30 }).tint('#704214');
        case 'brillo': case 'bright':
            // Valor de brillo entre 0.5 y 3.0. Por defecto 1.5.
            const brightnessValue = Math.min(Math.max(parseFloat(params.value) || 1.5, 0.5), 3.0);
            return imgSharp.modulate({ brightness: brightnessValue });
        case 'contraste': case 'contrast':
            // Valor de contraste entre 0.5 y 2.0. Por defecto 1.5.
            const contrastValue = Math.min(Math.max(parseFloat(params.value) || 1.5, 0.5), 2.0);
            // Offset para el contraste, ajustado proporcionalmente
            const contrastOffset = Math.min(Math.max(parseFloat(params.value) || -0.5, -1.0), 0.5);
            return imgSharp.linear(contrastValue, contrastOffset);
        case 'saturar':
            // Valor de saturación entre 1.0 y 3.0. Por defecto 2.0.
            const saturateValue = Math.min(Math.max(parseFloat(params.value) || 2.0, 1.0), 3.0);
            return imgSharp.modulate({ saturation: saturateValue });
        case 'desaturar':
            // Valor de saturación entre 0.0 y 1.0. Por defecto 0.3.
            const desaturateValue = Math.min(Math.max(parseFloat(params.value) || 0.3, 0.0), 1.0);
            return imgSharp.modulate({ saturation: desaturateValue });
        case 'hue':
            // Valor de rotación de tono entre 0 y 360. Por defecto 90.
            const hueValue = Math.min(Math.max(parseInt(params.value, 10) || 90, 0), 360);
            return imgSharp.modulate({ hue: hueValue });
        case 'invert': case 'negativo': return imgSharp.negate();
        case 'sharpen':
            // Valor de sigma para sharpen entre 0.5 y 10. Por defecto 1.0.
            const sharpenSigma = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.5), 10.0);
            return imgSharp.sharpen({ sigma: sharpenSigma });
        case 'solarize':
            // Valor de umbral para solarize entre 0 y 255. Por defecto 128.
            const solarizeThreshold = Math.min(Math.max(parseInt(params.value, 10) || 128, 0), 255);
            return imgSharp.linear(-1, solarizeThreshold);
        case 'gamma':
            // Valor de gamma entre 1.0 y 3.0. Por defecto 2.2.
            const gammaValue = Math.min(Math.max(parseFloat(params.value) || 2.2, 1.0), 3.0);
            return imgSharp.gamma(gammaValue);
        case 'vintage':
            // Valores de saturación y brillo para vintage. Por defecto 0.7 y 1.1.
            const vintageSaturation = Math.min(Math.max(parseFloat(params.value) || 0.7, 0.1), 2.0);
            const vintageBrightness = Math.min(Math.max(parseFloat(params.value) || 1.1, 0.5), 2.0);
            return imgSharp.modulate({ saturation: vintageSaturation, brightness: vintageBrightness }).tint('#704214');
        case 'cold':
            // Opacidad del tinte frío entre 0.1 y 1.0. Por defecto 1.0.
            const coldOpacity = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 1.0);
            return imgSharp.tint('#00eaff').modulate({ brightness: 1, saturation: 1, hue: 0, alpha: coldOpacity });
        case 'warm':
            // Opacidad del tinte cálido entre 0.1 y 1.0. Por defecto 1.0.
            const warmOpacity = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 1.0);
            return imgSharp.tint('#ffb347').modulate({ brightness: 1, saturation: 1, hue: 0, alpha: warmOpacity });
        case 'cartoon':
            // Valores para cartoon. Por defecto saturation: 1.5, brightness: 1.2, linear: 1.2, -0.2.
            const cartoonSaturation = Math.min(Math.max(parseFloat(params.value) || 1.5, 0.5), 3.0);
            const cartoonBrightness = Math.min(Math.max(parseFloat(params.value) || 1.2, 0.5), 2.0);
            return imgSharp.sharpen().modulate({ saturation: cartoonSaturation, brightness: cartoonBrightness }).linear(1.2, -0.2);
        case 'red':
            // Opacidad del tinte rojo entre 0.1 y 1.0. Por defecto 1.0.
            const redOpacity = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 1.0);
            return imgSharp.tint('#ff0000').modulate({ brightness: 1, saturation: 1, hue: 0, alpha: redOpacity });
        case 'green':
            // Opacidad del tinte verde entre 0.1 y 1.0. Por defecto 1.0.
            const greenOpacity = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 1.0);
            return imgSharp.tint('#00ff00').modulate({ brightness: 1, saturation: 1, hue: 0, alpha: greenOpacity });
        case 'blue':
            // Opacidad del tinte azul entre 0.1 y 1.0. Por defecto 1.0.
            const blueOpacity = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 1.0);
            return imgSharp.tint('#0000ff').modulate({ brightness: 1, saturation: 1, hue: 0, alpha: blueOpacity });
        case 'mirror': return imgSharp.flop();
        case 'flip': return imgSharp.flip();
        case 'frame':
            // Tamaño del borde entre 10 y 100. Por defecto 20.
            const frameSize = Math.min(Math.max(parseInt(params.value, 10) || 20, 10), 100);
            return imgSharp.extend({ top: frameSize, bottom: frameSize, left: frameSize, right: frameSize, background: '#ffb6c1' });
        case 'crop':
            // Tamaño del recorte (lado del cuadrado) entre 128 y 512. Por defecto 384.
            const cropSize = Math.min(Math.max(parseInt(params.value, 10) || 384, 128), 512);
            const cropLeft = Math.floor((512 - cropSize) / 2);
            const cropTop = Math.floor((512 - cropSize) / 2);
            return imgSharp.extract({ left: cropLeft, top: cropTop, width: cropSize, height: cropSize });
        case 'edge':
            // Intensidad del filtro de bordes. Por defecto 8.
            const edgeIntensity = Math.min(Math.max(parseFloat(params.value) || 8, 1), 20);
            return imgSharp.convolve({ width: 3, height: 3, kernel: [-1,-1,-1,-1,edgeIntensity,-1,-1,-1,-1] });
        case 'emboss':
            // Intensidad del filtro de relieve. Por defecto 1.
            const embossIntensity = Math.min(Math.max(parseFloat(params.value) || 1, 0.1), 5);
            return imgSharp.convolve({ width: 3, height: 3, kernel: [-2,-1,0,-1,embossIntensity,1,0,1,2] });
        

        // --- Nuevos Filtros Estéticos ---
        case 'kawaii-saturado':
            // Saturación entre 1.0 y 2.0 (defecto 1.4), Brillo entre 0.8 y 1.5 (defecto 1.1), Opacidad SVG entre 0.1 y 0.5 (defecto 0.3).
            const kawaiiSaturation = Math.min(Math.max(parseFloat(params.value) || 1.4, 1.0), 2.0);
            const kawaiiBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.1, 0.8), 1.5);
            const kawaiiOpacity = Math.min(Math.max(parseFloat(params.value3) || 0.3, 0.1), 0.5);
            const kawaiiSvg = `<svg><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffb6d9"/><stop offset="50%" stop-color="#ffd6f2"/><stop offset="100%" stop-color="#c0f5ff"/></linearGradient><rect width="512" height="512" fill="url(#g)" opacity="${kawaiiOpacity}" style="mix-blend-mode: overlay;"/></svg>`;
            const kawaiiBuffer = await renderSvgToBuffer(kawaiiSvg, 512, 512);
            return imgSharp.modulate({ saturation: kawaiiSaturation, brightness: kawaiiBrightness }).composite([{ input: kawaiiBuffer, blend: 'soft-light' }]);
        case 'zorra-saturada':
            // Saturación entre 1.0 y 2.0 (defecto 1.5), Brillo entre 0.8 y 1.5 (defecto 1.1), Opacidad SVG entre 0.1 y 0.5 (defecto 0.25).
            const zorraSaturation = Math.min(Math.max(parseFloat(params.value) || 1.5, 1.0), 2.0);
            const zorraBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.1, 0.8), 1.5);
            const zorraOpacity = Math.min(Math.max(parseFloat(params.value3) || 0.25, 0.1), 0.5);
            const zorraSvg = `<svg><radialGradient id="g"><stop offset="0%" stop-color="#ff5c8a"/><stop offset="100%" stop-color="#ff97ae"/></radialGradient><rect width="512" height="512" fill="url(#g)" opacity="${zorraOpacity}" style="mix-blend-mode: multiply;"/></svg>`;
            const zorraBuffer = await renderSvgToBuffer(zorraSvg, 512, 512);
            return imgSharp.modulate({ saturation: zorraSaturation, brightness: zorraBrightness }).linear(1.1, 0).composite([{ input: zorraBuffer, blend: 'overlay' }]);
        case 'glow-saturation':
            // Saturación entre 1.0 y 2.0 (defecto 1.2), Brillo entre 0.8 y 1.5 (defecto 1.2), Opacidad SVG entre 0.1 y 1.0 (defecto 0.7).
            const glowSaturation = Math.min(Math.max(parseFloat(params.value) || 1.2, 1.0), 2.0);
            const glowBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.2, 0.8), 1.5);
            const glowOpacity = Math.min(Math.max(parseFloat(params.value3) || 0.7, 0.1), 1.0);
            const glowSvg = `<svg><radialGradient id="g"><stop offset="0%" stop-color="#ffeef3" stop-opacity="${glowOpacity}"/><stop offset="100%" stop-color="#f9bce8" stop-opacity="0"/></radialGradient><rect width="512" height="512" fill="url(#g)"/></svg>`;
            const glowBuffer = await renderSvgToBuffer(glowSvg, 512, 512);
            return imgSharp.modulate({ saturation: glowSaturation, brightness: glowBrightness }).composite([{ input: glowBuffer, blend: 'screen' }]);
        case 'makima-red':
            // Saturación entre 1.0 y 2.0 (defecto 1.3), Linear entre 1.0 y 2.0 (defecto 1.2), Tinte entre 0.1 y 1.0 (defecto 1.0).
            const makimaSaturation = Math.min(Math.max(parseFloat(params.value) || 1.3, 1.0), 2.0);
            const makimaLinear = Math.min(Math.max(parseFloat(params.value2) || 1.2, 1.0), 2.0);
            const makimaTintOpacity = Math.min(Math.max(parseFloat(params.value3) || 1.0, 0.1), 1.0);
            return imgSharp.modulate({ saturation: makimaSaturation }).tint('#c10031').linear(makimaLinear, -10).modulate({ alpha: makimaTintOpacity });
        case 'vhs-porno':
            // Saturación entre 1.0 y 2.0 (defecto 1.6), Brillo entre 0.5 y 1.5 (defecto 0.9), Linear entre 1.0 y 2.0 (defecto 1.3), Sharpen entre 0.5 y 2.0 (defecto 1.0), Opacidad SVG entre 0.05 y 0.2 (defecto 0.1).
            const vhsSaturation = Math.min(Math.max(parseFloat(params.value) || 1.6, 1.0), 2.0);
            const vhsBrightness = Math.min(Math.max(parseFloat(params.value2) || 0.9, 0.5), 1.5);
            const vhsLinear = Math.min(Math.max(parseFloat(params.value3) || 1.3, 1.0), 2.0);
            const vhsSharpen = Math.min(Math.max(parseFloat(params.value4) || 1.0, 0.5), 2.0);
            const vhsOpacity = Math.min(Math.max(parseFloat(params.value5) || 0.1, 0.05), 0.2);
            const vhsSvg = `<svg><rect width="512" height="512" fill="#ff55cc" opacity="${vhsOpacity}" style="mix-blend-mode: screen;"/><rect width="512" height="512" fill="#33ffff" opacity="${vhsOpacity}" style="mix-blend-mode: screen;"/></svg>`;
            const vhsBuffer = await renderSvgToBuffer(vhsSvg, 512, 512);
            return imgSharp.modulate({ saturation: vhsSaturation, brightness: vhsBrightness }).linear(vhsLinear, 0).sharpen({ sigma: vhsSharpen }).composite([{ input: vhsBuffer, blend: 'overlay' }]);
        case 'soft-saturated':
            // Saturación entre 1.0 y 2.0 (defecto 1.2), Brillo entre 0.8 y 1.5 (defecto 1.05), Opacidad SVG entre 0.1 y 0.5 (defecto 0.2).
            const softSaturation = Math.min(Math.max(parseFloat(params.value) || 1.2, 1.0), 2.0);
            const softBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.05, 0.8), 1.5);
            const softOpacity = Math.min(Math.max(parseFloat(params.value3) || 0.2, 0.1), 0.5);
            const softSvg = `<svg><rect width="512" height="512" fill="#ffc8e2" opacity="${softOpacity}" style="mix-blend-mode: soft-light;"/></svg>`;
            const softBuffer = await renderSvgToBuffer(softSvg, 512, 512);
            return imgSharp.modulate({ saturation: softSaturation, brightness: softBrightness }).composite([{ input: softBuffer, blend: 'overlay' }]);
        case 'saturacion-vaporwave':
            // Saturación entre 1.0 y 2.0 (defecto 1.4), Hue entre -50 y 50 (defecto -10), Opacidad SVG entre 0.1 y 0.5 (defecto 0.3).
            const vaporwaveSaturation = Math.min(Math.max(parseFloat(params.value) || 1.4, 1.0), 2.0);
            const vaporwaveHue = Math.min(Math.max(parseInt(params.value2, 10) || -10, -50), 50);
            const vaporwaveOpacity = Math.min(Math.max(parseFloat(params.value3) || 0.3, 0.1), 0.5);
            const vaporwaveSvg = `<svg><linearGradient id="g" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#ff70a6"/><stop offset="50%" stop-color="#8ecae6"/><stop offset="100%" stop-color="#b5179e"/></linearGradient><rect width="512" height="512" fill="url(#g)" opacity="${vaporwaveOpacity}" style="mix-blend-mode: overlay;"/></svg>`;
            const vaporwaveBuffer = await renderSvgToBuffer(vaporwaveSvg, 512, 512);
            return imgSharp.modulate({ saturation: vaporwaveSaturation, hue: vaporwaveHue }).composite([{ input: vaporwaveBuffer, blend: 'overlay' }]);
        case 'wet-glow-saturation':
            // Saturación entre 1.0 y 2.0 (defecto 1.3), Brillo entre 1.0 y 1.5 (defecto 1.25), Linear entre 1.0 y 2.0 (defecto 1.1), Sharpen entre 0.1 y 1.0 (defecto 0.5), Opacidad SVG entre 0.1 y 1.0 (defecto 0.6).
            const wetGlowSaturation = Math.min(Math.max(parseFloat(params.value) || 1.3, 1.0), 2.0);
            const wetGlowBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.25, 1.0), 1.5);
            const wetGlowLinear = Math.min(Math.max(parseFloat(params.value3) || 1.1, 1.0), 2.0);
            const wetGlowSharpen = Math.min(Math.max(parseFloat(params.value4) || 0.5, 0.1), 1.0);
            const wetGlowOpacity = Math.min(Math.max(parseFloat(params.value5) || 0.6, 0.1), 1.0);
            const wetGlowSvg = `<svg><radialGradient id="g"><stop offset="50%" stop-color="#fff4f4" stop-opacity="${wetGlowOpacity}"/><stop offset="100%" stop-color="#ffadc2" stop-opacity="0"/></radialGradient><rect width="512" height="512" fill="url(#g)"/></svg>`;
            const wetGlowBuffer = await renderSvgToBuffer(wetGlowSvg, 512, 512);
            return imgSharp.modulate({ saturation: wetGlowSaturation, brightness: wetGlowBrightness }).linear(wetGlowLinear, 0).sharpen({ sigma: wetGlowSharpen }).composite([{ input: wetGlowBuffer, blend: 'screen' }]);
        case 'chaos-saturation':
            // Saturación entre 1.5 y 3.5 (defecto 2.5), Linear entre 1.0 y 2.0 (defecto 1.5).
            const chaosSaturation = Math.min(Math.max(parseFloat(params.value) || 2.5, 1.5), 3.5);
            const chaosLinear = Math.min(Math.max(parseFloat(params.value2) || 1.5, 1.0), 2.0);
            return imgSharp.modulate({ saturation: chaosSaturation }).linear(chaosLinear, 0);
        case 'saturation-burn':
            // Saturación entre 1.0 y 2.0 (defecto 1.6), Brillo entre 0.8 y 1.5 (defecto 1.1), Linear entre 1.0 y 2.0 (defecto 1.2), Tinte entre 0.1 y 1.0 (defecto 1.0).
            const burnSaturation = Math.min(Math.max(parseFloat(params.value) || 1.6, 1.0), 2.0);
            const burnBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.1, 0.8), 1.5);
            const burnLinear = Math.min(Math.max(parseFloat(params.value3) || 1.2, 1.0), 2.0);
            const burnTintOpacity = Math.min(Math.max(parseFloat(params.value4) || 1.0, 0.1), 1.0);
            return imgSharp.modulate({ saturation: burnSaturation, brightness: burnBrightness }).tint('#ff6600').linear(burnLinear, 0).modulate({ alpha: burnTintOpacity });
        case 'cum-saturation':
            // Saturación entre 0.5 y 1.5 (defecto 0.8), Brillo entre 1.0 y 1.5 (defecto 1.3), Opacidad SVG entre 0.1 y 0.5 (defecto 0.4).
            const cumSaturation = Math.min(Math.max(parseFloat(params.value) || 0.8, 0.5), 1.5);
            const cumBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.3, 1.0), 1.5);
            const cumOpacity = Math.min(Math.max(parseFloat(params.value3) || 0.4, 0.1), 0.5);
            const cumSvg = `<svg><rect width="512" height="512" fill="#fff0f8" opacity="${cumOpacity}" style="mix-blend-mode: screen;"/></svg>`;
            const cumBuffer = await renderSvgToBuffer(cumSvg, 512, 512);
            return imgSharp.modulate({ saturation: cumSaturation, brightness: cumBrightness }).composite([{ input: cumBuffer, blend: 'soft-light' }]);
        case 'glitch-rgb':
            // Offset de los canales RGB entre 0 y 10. Por defecto 5.
            const glitchOffset = Math.min(Math.max(parseInt(params.value, 10) || 5, 0), 10);
            const channels = [
                imgSharp.clone().extractChannel('red').toBuffer(),
                imgSharp.clone().extractChannel('green').toBuffer(),
                imgSharp.clone().extractChannel('blue').toBuffer()
            ];
            return Promise.all(channels).then(async ([r, g, b]) => {
                return imgSharp.composite([
                    { input: r, blend: 'add', top: glitchOffset, left: -glitchOffset },
                    { input: g, blend: 'add', top: -glitchOffset, left: 0 },
                    { input: b, blend: 'add', top: 0, left: glitchOffset }
                ]);
            });
        case 'saturation':
            // Umbral de saturación entre 0.1 y 1.0. Por defecto 0.5.
            const threshold = Math.min(Math.max(parseFloat(params.value) || 0.5, 0.1), 1.0);
            return imgSharp.modulate({ saturation: threshold });
        case 'metallic-gloss':
            // Linear entre 1.0 y 3.0 (defecto 2.5), Brillo entre 1.0 y 2.0 (defecto 1.2).
            const metallicLinear = Math.min(Math.max(parseFloat(params.value) || 2.5, 1.0), 3.0);
            const metallicBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.2, 1.0), 2.0);
            return imgSharp.grayscale().linear(metallicLinear, -50).modulate({ brightness: metallicBrightness });
        case 'femboy-noir-saturado':
            // Linear entre 1.0 y 2.5 (defecto 1.8), Opacidad SVG entre 0.1 y 0.5 (defecto 0.25).
            const femboyLinear = Math.min(Math.max(parseFloat(params.value) || 1.8, 1.0), 2.5);
            const femboyOpacity = Math.min(Math.max(parseFloat(params.value2) || 0.25, 0.1), 0.5);
            const femboySvg = `<svg><rect width="512" height="512" fill="#ff69b4" opacity="${femboyOpacity}" style="mix-blend-mode: overlay;"/></svg>`;
            const femboyBuffer = await renderSvgToBuffer(femboySvg, 512, 512);
            return imgSharp.grayscale().linear(femboyLinear, 0).composite([{ input: femboyBuffer, blend: 'overlay' }]);
        case 'super-saturacion':
            // Saturación entre 2.0 y 5.0 (defecto 3.5), Brillo entre 0.8 y 1.5 (defecto 1.1).
            const superSaturation = Math.min(Math.max(parseFloat(params.value) || 3.5, 2.0), 5.0);
            const superBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.1, 0.8), 1.5);
            return imgSharp.modulate({ saturation: superSaturation, brightness: superBrightness });

        // --- Filtros de Anime ---
        case 'anime-outline':
            // Umbral para el contorno entre 0 y 255. Por defecto 50.
            const outlineThreshold = Math.min(Math.max(parseInt(params.value, 10) || 50, 0), 255);
            const outline = imgSharp.clone().grayscale().convolve({ width: 3, height: 3, kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1] }).threshold(outlineThreshold).negate();
            return imgSharp.composite([{ input: outline, blend: 'multiply' }]);
        case 'vibrant-anime':
            // Saturación entre 1.0 y 2.5 (defecto 1.8), Brillo entre 0.8 y 1.5 (defecto 1.1), Linear entre 1.0 y 2.0 (defecto 1.1), Sharpen entre 0.5 y 2.0 (defecto 1.0).
            const vibrantSaturation = Math.min(Math.max(parseFloat(params.value) || 1.8, 1.0), 2.5);
            const vibrantBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.1, 0.8), 1.5);
            const vibrantLinear = Math.min(Math.max(parseFloat(params.value3) || 1.1, 1.0), 2.0);
            const vibrantSharpen = Math.min(Math.max(parseFloat(params.value4) || 1.0, 0.5), 2.0);
            return imgSharp.modulate({ saturation: vibrantSaturation, brightness: vibrantBrightness }).linear(vibrantLinear, 0).sharpen({ sigma: vibrantSharpen });
        case 'ghibli-pastel':
            // Saturación entre 0.5 y 1.5 (defecto 0.8), Brillo entre 1.0 y 1.5 (defecto 1.15), Tinte entre 0.1 y 1.0 (defecto 1.0), Blur entre 0.1 y 1.0 (defecto 0.3).
            const ghibliSaturation = Math.min(Math.max(parseFloat(params.value) || 0.8, 0.5), 1.5);
            const ghibliBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.15, 1.0), 1.5);
            const ghibliTintOpacity = Math.min(Math.max(parseFloat(params.value3) || 1.0, 0.1), 1.0);
            const ghibliBlur = Math.min(Math.max(parseFloat(params.value4) || 0.3, 0.1), 1.0);
            return imgSharp.modulate({ saturation: ghibliSaturation, brightness: ghibliBrightness }).tint('#e0f0d9').blur(ghibliBlur).modulate({ alpha: ghibliTintOpacity });
        case 'manga-dots':
            // Tamaño del punto entre 1 y 5. Por defecto 1.
            const dotSize = Math.min(Math.max(parseInt(params.value, 10) || 1, 1), 5);
            // Opacidad de los puntos entre 0.1 y 0.8. Por defecto 0.4.
            const dotsOpacity = Math.min(Math.max(parseFloat(params.value2) || 0.4, 0.1), 0.8);
            const dotsSvg = `<svg><defs><pattern id="d" width="${dotSize*4}" height="${dotSize*4}" patternUnits="userSpaceOnUse"><circle cx="${dotSize*2}" cy="${dotSize*2}" r="${dotSize}" fill="black"/></pattern></defs><rect width="512" height="512" fill="url(#d)" opacity="${dotsOpacity}"/></svg>`;
            const dotsBuffer = await renderSvgToBuffer(dotsSvg, 512, 512);
            return imgSharp.grayscale().composite([{ input: dotsBuffer, blend: 'multiply' }]);
        case '90s-anime':
            // Saturación entre 0.5 y 1.5 (defecto 0.9), Brillo entre 0.8 y 1.5 (defecto 1.05), Tinte entre 0.1 y 1.0 (defecto 1.0), Ruido entre 0 y 50 (defecto 15).
            const anime90sSaturation = Math.min(Math.max(parseFloat(params.value) || 0.9, 0.5), 1.5);
            const anime90sBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.05, 0.8), 1.5);
            const anime90sTintOpacity = Math.min(Math.max(parseFloat(params.value3) || 1.0, 0.1), 1.0);
            const anime90sNoise = Math.min(Math.max(parseInt(params.value4, 10) || 15, 0), 50);
            return imgSharp.modulate({ saturation: anime90sSaturation, brightness: anime90sBrightness }).tint('#fef5e4').noise(anime90sNoise).modulate({ alpha: anime90sTintOpacity });
        case 'cyberpunk-neon':
            // Linear entre 1.0 y 2.0 (defecto 1.5), Saturación entre 1.0 y 2.5 (defecto 1.5), Opacidad SVG entre 0.1 y 0.8 (defecto 0.4).
            const cyberpunkLinear = Math.min(Math.max(parseFloat(params.value) || 1.5, 1.0), 2.0);
            const cyberpunkSaturation = Math.min(Math.max(parseFloat(params.value2) || 1.5, 1.0), 2.5);
            const cyberpunkOpacity = Math.min(Math.max(parseFloat(params.value3) || 0.4, 0.1), 0.8);
            const neonGradSvg = `<svg><linearGradient id="g" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#f0f"/><stop offset="50%" stop-color="#0ff"/></linearGradient><rect width="512" height="512" fill="url(#g)" opacity="${cyberpunkOpacity}"/></svg>`;
            const neonGradBuffer = await renderSvgToBuffer(neonGradSvg, 512, 512);
            return imgSharp.linear(cyberpunkLinear, -20).modulate({ saturation: cyberpunkSaturation }).composite([{ input: neonGradBuffer, blend: 'screen' }]);
        case 'isekai-fantasy':
            // Saturación entre 1.0 y 2.0 (defecto 1.4), Brillo entre 1.0 y 1.5 (defecto 1.3), Tinte entre 0.1 y 1.0 (defecto 1.0), Sharpen entre 0.1 y 1.0 (defecto 0.5).
            const isekaiSaturation = Math.min(Math.max(parseFloat(params.value) || 1.4, 1.0), 2.0);
            const isekaiBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.3, 1.0), 1.5);
            const isekaiTintOpacity = Math.min(Math.max(parseFloat(params.value3) || 1.0, 0.1), 1.0);
            const isekaiSharpen = Math.min(Math.max(parseFloat(params.value4) || 0.5, 0.1), 1.0);
            return imgSharp.modulate({ saturation: isekaiSaturation, brightness: isekaiBrightness }).tint('#fff2cc').sharpen({ sigma: isekaiSharpen }).modulate({ alpha: isekaiTintOpacity });
        case 'magic-aura':
            // Opacidad del aura entre 0.1 y 1.0. Por defecto 0.5.
            const auraOpacity = Math.min(Math.max(parseFloat(params.value) || 0.5, 0.1), 1.0);
            const auraSvg = `<svg><radialGradient id="g"><stop offset="40%" stop-color="transparent"/><stop offset="80%" stop-color="#8a2be2" stop-opacity="${auraOpacity}"/><stop offset="100%" stop-color="transparent"/></radialGradient><rect width="512" height="512" fill="url(#g)"/></svg>`;
            const auraBuffer = await renderSvgToBuffer(auraSvg, 512, 512);
            return imgSharp.composite([{ input: auraBuffer, blend: 'screen' }]);
        case 'lens-flare':
            // Radio del flare entre 50 y 250 (defecto 150), Opacidad entre 0.1 y 0.5 (defecto 0.2).
            const flareRadius = Math.min(Math.max(parseInt(params.value, 10) || 150, 50), 250);
            const flareOpacity = Math.min(Math.max(parseFloat(params.value2) || 0.2, 0.1), 0.5);
            const flareSvg = `<svg><circle cx="100" cy="100" r="${flareRadius}" fill="#fff" opacity="${flareOpacity}"/><circle cx="120" cy="120" r="${flareRadius * 0.5}" fill="#fff" opacity="${flareOpacity * 0.75}"/><path d="M50,50 L462,462" stroke="#fff" stroke-width="1" stroke-opacity="${flareOpacity * 0.5}"/></svg>`;
            const flareBuffer = await renderSvgToBuffer(flareSvg, 512, 512);
            return imgSharp.composite([{ input: flareBuffer, blend: 'screen' }]);
        case 'speed-lines':
            // Número de líneas entre 10 y 100 (defecto 50), Opacidad entre 0.1 y 1.0 (defecto 0.6).
            const lineCount = Math.min(Math.max(parseInt(params.value, 10) || 50, 10), 100);
            const lineOpacity = Math.min(Math.max(parseFloat(params.value2) || 0.6, 0.1), 1.0);
            const linesSvg = `<svg>${Array.from({length: lineCount}, () => {
                const angle = Math.random() * 360;
                const length = 256 + Math.random() * 256;
                const x2 = 256 + length * Math.cos(angle * Math.PI / 180);
                const y2 = 256 + length * Math.sin(angle * Math.PI / 180);
                return `<line x1="256" y1="256" x2="${x2}" y2="${y2}" stroke="white" stroke-width="1.5" stroke-opacity="${lineOpacity}"/>`;
            }).join('')}</svg>`;
            const linesBuffer = await renderSvgToBuffer(linesSvg, 512, 512);
            return imgSharp.composite([{ input: linesBuffer, blend: 'screen' }]);
        case 'cel-shade':
            // Niveles de posterización entre 2 y 8 (defecto 4), Umbral del contorno entre 0 y 255 (defecto 50).
            const posterizeLevels = Math.min(Math.max(parseInt(params.value, 10) || 4, 2), 8);
            const celOutlineThreshold = Math.min(Math.max(parseInt(params.value2, 10) || 50, 0), 255);
            return imgSharp.posterize(posterizeLevels).composite([{ input: (await imgSharp.clone().grayscale().convolve({ width: 3, height: 3, kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1] }).threshold(celOutlineThreshold).negate().toBuffer()), blend: 'multiply' }]);
        case 'dark-abyss':
            // Linear entre 1.0 y 2.0 (defecto 1.5), Saturación entre 0.1 y 1.0 (defecto 0.4), Brillo entre 0.1 y 1.0 (defecto 0.6), Tinte entre 0.1 y 1.0 (defecto 1.0).
            const abyssLinear = Math.min(Math.max(parseFloat(params.value) || 1.5, 1.0), 2.0);
            const abyssSaturation = Math.min(Math.max(parseFloat(params.value2) || 0.4, 0.1), 1.0);
            const abyssBrightness = Math.min(Math.max(parseFloat(params.value3) || 0.6, 0.1), 1.0);
            const abyssTintOpacity = Math.min(Math.max(parseFloat(params.value4) || 1.0, 0.1), 1.0);
            return imgSharp.linear(abyssLinear, -30).modulate({ saturation: abyssSaturation, brightness: abyssBrightness }).tint('#4b0082').modulate({ alpha: abyssTintOpacity });
        case 'shojo-sparkle':
            // Saturación entre 0.5 y 1.5 (defecto 0.9), Brillo entre 1.0 y 1.5 (defecto 1.2), Tinte entre 0.1 y 1.0 (defecto 1.0), Cantidad de destellos entre 10 y 50 (defecto 30), Opacidad de destellos entre 0.1 y 1.0 (defecto 0.8).
            const shojoSaturation = Math.min(Math.max(parseFloat(params.value) || 0.9, 0.5), 1.5);
            const shojoBrightness = Math.min(Math.max(parseFloat(params.value2) || 1.2, 1.0), 1.5);
            const shojoTintOpacity = Math.min(Math.max(parseFloat(params.value3) || 1.0, 0.1), 1.0);
            const sparkleCount = Math.min(Math.max(parseInt(params.value4, 10) || 30, 10), 50);
            const sparkleOpacity = Math.min(Math.max(parseFloat(params.value5) || 0.8, 0.1), 1.0);
            const sparklesSvg = `<svg>${Array.from({length: sparkleCount}, () => `<path d="M${Math.random()*512},${Math.random()*512} l5,2 l2,5 l-2,5 l-5,2 l-5,-2 l-2,-5 l2,-5 z" fill="white" opacity="${sparkleOpacity}"/>`).join('')}</svg>`;
            const sparklesBuffer = await renderSvgToBuffer(sparklesSvg, 512, 512);
            return imgSharp.modulate({ saturation: shojoSaturation, brightness: shojoBrightness }).tint('#ffebf7').composite([{ input: sparklesBuffer, blend: 'screen' }]).modulate({ alpha: shojoTintOpacity });
        case 'watercolor-anime':
            // Radio de la mediana entre 1 y 10 (defecto 4), Saturación entre 1.0 y 1.5 (defecto 1.1), Brillo entre 1.0 y 1.5 (defecto 1.1), Blur entre 0.1 y 1.0 (defecto 0.5).
            const watercolorMedian = Math.min(Math.max(parseInt(params.value, 10) || 4, 1), 10);
            const watercolorSaturation = Math.min(Math.max(parseFloat(params.value2) || 1.1, 1.0), 1.5);
            const watercolorBrightness = Math.min(Math.max(parseFloat(params.value3) || 1.1, 1.0), 1.5);
            const watercolorBlur = Math.min(Math.max(parseFloat(params.value4) || 0.5, 0.1), 1.0);
            return imgSharp.median(watercolorMedian).modulate({ saturation: watercolorSaturation, brightness: watercolorBrightness }).blur(watercolorBlur);

        // --- Filtros de Colorización de Manga ---
        case 'manga_classic': {
            // Opacidad del gradiente entre 0.1 y 1.0. Por defecto 1.0.
            const gradientOpacity = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 1.0);
            const gradientSvg = `<svg><linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#4d433e"/><stop offset="50%" stop-color="#a08a7e"/><stop offset="100%" stop-color="#f0e4d8"/></linearGradient><rect width="512" height="512" fill="url(#g)" opacity="${gradientOpacity}"/></svg>`;
            const gradientBuffer = await renderSvgToBuffer(gradientSvg, 512, 512);
            return imgSharp.grayscale().composite([{ input: gradientBuffer, blend: 'overlay' }]);
        }
        case 'manga_sunset': {
            // Opacidad del gradiente entre 0.1 y 1.0. Por defecto 1.0.
            const gradientOpacity = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 1.0);
            const gradientSvg = `<svg><linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#3d2c5c"/><stop offset="50%" stop-color="#f97754"/><stop offset="100%" stop-color="#fde5a3"/></linearGradient><rect width="512" height="512" fill="url(#g)" opacity="${gradientOpacity}"/></svg>`;
            const gradientBuffer = await renderSvgToBuffer(gradientSvg, 512, 512);
            return imgSharp.grayscale().composite([{ input: gradientBuffer, blend: 'overlay' }]);
        }
        case 'manga_neon': {
            // Opacidad del gradiente entre 0.1 y 1.0. Por defecto 1.0.
            const gradientOpacity = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 1.0);
            const gradientSvg = `<svg><linearGradient id="g" x1="1" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#0d0221"/><stop offset="50%" stop-color="#f0f"/><stop offset="100%" stop-color="#0ff"/></linearGradient><rect width="512" height="512" fill="url(#g)" opacity="${gradientOpacity}"/></svg>`;
            const gradientBuffer = await renderSvgToBuffer(gradientSvg, 512, 512);
            return imgSharp.grayscale().composite([{ input: gradientBuffer, blend: 'overlay' }]);
        }
        case 'manga_ocean': {
            // Opacidad del gradiente entre 0.1 y 1.0. Por defecto 1.0.
            const gradientOpacity = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 1.0);
            const gradientSvg = `<svg><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#b2e2f2"/><stop offset="50%" stop-color="#22a6b3"/><stop offset="100%" stop-color="#0e4950"/></linearGradient><rect width="512" height="512" fill="url(#g)" opacity="${gradientOpacity}"/></svg>`;
            const gradientBuffer = await renderSvgToBuffer(gradientSvg, 512, 512);
            return imgSharp.grayscale().composite([{ input: gradientBuffer, blend: 'overlay' }]);
        }
        case 'manga_fire': {
            // Opacidad del gradiente entre 0.1 y 1.0. Por defecto 1.0.
            const gradientOpacity = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 1.0);
            const gradientSvg = `<svg><linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#ff4800"/><stop offset="50%" stop-color="#ff8c00"/><stop offset="100%" stop-color="#ffee00"/></linearGradient><rect width="512" height="512" fill="url(#g)" opacity="${gradientOpacity}"/></svg>`;
            const gradientBuffer = await renderSvgToBuffer(gradientSvg, 512, 512);
            return imgSharp.grayscale().composite([{ input: gradientBuffer, blend: 'overlay' }]);
        }
        case 'manga_forest': {
            // Opacidad del gradiente entre 0.1 y 1.0. Por defecto 1.0.
            const gradientOpacity = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 1.0);
            const gradientSvg = `<svg><linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#283618"/><stop offset="50%" stop-color="#606c38"/><stop offset="100%" stop-color="#fefae0"/></linearGradient><rect width="512" height="512" fill="url(#g)" opacity="${gradientOpacity}"/></svg>`;
            const gradientBuffer = await renderSvgToBuffer(gradientSvg, 512, 512);
            return imgSharp.grayscale().composite([{ input: gradientBuffer, blend: 'overlay' }]);
        }
        case 'manga_retro': {
            // Opacidad del gradiente entre 0.1 y 1.0. Por defecto 1.0.
            const gradientOpacity = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 1.0);
            const gradientSvg = `<svg><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d4c8a0"/><stop offset="50%" stop-color="#a0937d"/><stop offset="100%" stop-color="#5e554a"/></linearGradient><rect width="512" height="512" fill="url(#g)" opacity="${gradientOpacity}"/></svg>`;
            const gradientBuffer = await renderSvgToBuffer(gradientSvg, 512, 512);
            return imgSharp.grayscale().composite([{ input: gradientBuffer, blend: 'overlay' }]);
        }

        // --- Filtros de Tono Dual (Duotone) ---
        case 'manga_ember': {
            // Brillo entre 0.5 y 1.5 (defecto 0.95), Linear entre 1.0 y 2.0 (defecto 1.1).
            const emberBrightness = Math.min(Math.max(parseFloat(params.value) || 0.95, 0.5), 1.5);
            const emberLinear = Math.min(Math.max(parseFloat(params.value2) || 1.1, 1.0), 2.0);
            return imgSharp.grayscale().tint('#dd2d2d').modulate({ brightness: emberBrightness }).linear(emberLinear, -10);
        }
        case 'manga_abyss': {
            // Brillo entre 0.5 y 1.5 (defecto 0.9), Linear entre 1.0 y 2.0 (defecto 1.1).
            const abyssBrightness = Math.min(Math.max(parseFloat(params.value) || 0.9, 0.5), 1.5);
            const abyssLinear = Math.min(Math.max(parseFloat(params.value2) || 1.1, 1.0), 2.0);
            return imgSharp.grayscale().tint('#2d57dd').modulate({ brightness: abyssBrightness }).linear(abyssLinear, -10);
        }

        // --- Filtros de Textura ---
        case 'manga_paper': {
            // Frecuencia base entre 0.1 y 2.0 (defecto 0.7), Opacidad entre 0.1 y 1.0 (defecto 1.0).
            const paperBaseFrequency = Math.min(Math.max(parseFloat(params.value) || 0.7, 0.1), 2.0);
            const paperOpacity = Math.min(Math.max(parseFloat(params.value2) || 1.0, 0.1), 1.0);
            const paperSvg = `<svg width="512" height="512"><filter id="f"><feTurbulence type="fractalNoise" baseFrequency="${paperBaseFrequency}" numOctaves="3" stitchTiles="stitch"/><feDiffuseLighting in="noise" lighting-color="#e0d6c5" surfaceScale="2"><feDistantLight azimuth="45" elevation="60"/></feDiffuseLighting></filter><rect width="512" height="512" filter="url(#f)" opacity="${paperOpacity}"/></svg>`;
            const paperBuffer = await renderSvgToBuffer(paperSvg, 512, 512);
            return imgSharp.composite([{ input: paperBuffer, blend: 'multiply' }]);
        }
        case 'manga_halftone': {
            // Tamaño del punto entre 1 y 5 (defecto 1.5), Opacidad entre 0.1 y 0.8 (defecto 0.3).
            const halftoneDotSize = Math.min(Math.max(parseFloat(params.value) || 1.5, 1.0), 5.0);
            const halftoneOpacity = Math.min(Math.max(parseFloat(params.value2) || 0.3, 0.1), 0.8);
            const dotsSvg = `<svg><defs><pattern id="d" width="${halftoneDotSize*4}" height="${halftoneDotSize*4}" patternUnits="userSpaceOnUse"><circle cx="${halftoneDotSize*2}" cy="${halftoneDotSize*2}" r="${halftoneDotSize}" fill="black"/></pattern></defs><rect width="512" height="512" fill="url(#d)" opacity="${halftoneOpacity}"/></svg>`;
            const dotsBuffer = await renderSvgToBuffer(dotsSvg, 512, 512);
            const colorSvg = `<svg><rect width="512" height="512" fill="#fce6a4" opacity="0.6"/></svg>`;
            const colorBuffer = await renderSvgToBuffer(colorSvg, 512, 512);
            return imgSharp.grayscale().composite([{ input: colorBuffer, blend: 'overlay' }, { input: dotsBuffer, blend: 'multiply' }]);
        }

        // --- Filtros de Estilo "Dibujo" ---
        case 'manga_sketch': {
            // Blur entre 0.1 y 2.0 (defecto 1.0), Linear entre 1.0 y 2.0 (defecto 1.5).
            const sketchBlur = Math.min(Math.max(parseFloat(params.value) || 1.0, 0.1), 2.0);
            const sketchLinear = Math.min(Math.max(parseFloat(params.value2) || 1.5, 1.0), 2.0);
            return imgSharp.grayscale().blur(sketchBlur).linear(sketchLinear, -20);
        }
        case 'manga_ink': {
            // Umbral entre 0 y 255. Por defecto 100.
            const inkThreshold = Math.min(Math.max(parseInt(params.value, 10) || 100, 0), 255);
            return imgSharp.grayscale().threshold(inkThreshold);
        }

        // --- Filtros de Ambiente y Efectos ---
        case 'manga_rain': {
            // Blur entre 0.1 y 1.0 (defecto 0.5), Cantidad de líneas de lluvia entre 30 y 100 (defecto 70), Opacidad de línea entre 0.1 y 0.8 (defecto 0.5).
            const rainBlur = Math.min(Math.max(parseFloat(params.value) || 0.5, 0.1), 1.0);
            const rainLineCount = Math.min(Math.max(parseInt(params.value2, 10) || 70, 30), 100);
            const rainLineOpacity = Math.min(Math.max(parseFloat(params.value3) || 0.5, 0.1), 0.8);
            const rainSvg = `<svg width="512" height="512">${Array.from({length: rainLineCount}, () => {
                const x1 = Math.random() * 512;
                const y1 = Math.random() * 512;
                return `<line x1="${x1}" y1="${y1}" x2="${x1 + 2}" y2="${y1 + 15}" stroke="white" stroke-width="1" stroke-opacity="${rainLineOpacity}"/>`;
            }).join('')}</svg>`;
            const rainBuffer = await renderSvgToBuffer(rainSvg, 512, 512);
            return imgSharp.blur(rainBlur).composite([{ input: rainBuffer, blend: 'screen' }]);
        }
        case 'manga_embers': {
            // Cantidad de ascuas entre 20 y 100 (defecto 50), Radio entre 0.5 y 5.0 (defecto 2.5), Opacidad entre 0.1 y 1.0 (defecto 0.7).
            const emberCount = Math.min(Math.max(parseInt(params.value, 10) || 50, 20), 100);
            const emberRadius = Math.min(Math.max(parseFloat(params.value2) || 2.5, 0.5), 5.0);
            const emberOpacity = Math.min(Math.max(parseFloat(params.value3) || 0.7, 0.1), 1.0);
            const embersSvg = `<svg width="512" height="512">${Array.from({length: emberCount}, () => {
                const cx = Math.random() * 512;
                const cy = Math.random() * 512;
                const r = Math.random() * emberRadius + 0.5;
                return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffac00" opacity="${emberOpacity}"/>`;
            }).join('')}</svg>`;
            const embersBuffer = await renderSvgToBuffer(embersSvg, 512, 512);
            return imgSharp.composite([{ input: embersBuffer, blend: 'screen' }]);
        }

        // --- Filtros de Arte Gráfico ---
        case 'manga_glitch': {
            // Offset del glitch entre 0 y 10. Por defecto 5.
            const glitchOffset = Math.min(Math.max(parseInt(params.value, 10) || 5, 0), 10);
            const glitchImg = await imgSharp.clone().convolve({ width: 3, height: 3, kernel: [1,0,-1,0,0,0,-1,0,1] }).toBuffer();
            return imgSharp.composite([{ input: glitchImg, blend: 'overlay', top: glitchOffset, left: glitchOffset }]);
        }
        case 'manga_screenprint': {
            // Umbral entre 0 y 255 (defecto 128), Opacidad del tinte entre 0.1 y 1.0 (defecto 1.0).
            const screenprintThreshold = Math.min(Math.max(parseInt(params.value, 10) || 128, 0), 255);
            const screenprintTintOpacity = Math.min(Math.max(parseFloat(params.value2) || 1.0, 0.1), 1.0);
            return imgSharp.grayscale().threshold(screenprintThreshold).tint('#e60023').modulate({ alpha: screenprintTintOpacity });
        }

        default: return imgSharp; // Devuelve la imagen sin cambios si el filtro no se reconoce
    }
}

module.exports = { applyFilter, renderSvgToBuffer };