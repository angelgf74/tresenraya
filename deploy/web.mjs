// Paso propio de srv (pasos en srv.json): convierte en versión web el www/ que va dentro del APK.
// srv ya ha copiado www/ a SRV_PAQUETE/web; este paso, sobre esa copia (www/ no se toca):
//   - quita <script src="cordova.js">, que solo existe dentro del APK;
//   - abre el CSP a WebAnalytics (script-src y connect-src) y cambia el comentario que explica
//     por qué la app no hace peticiones;
//   - añade el tracker de WebAnalytics al final del <body>;
//   - copia la política de privacidad (playstore/fuentes/privacy-policy.html), que Play enlaza.
// Lo hacía deploy-web.ps1. Si un parche no encuentra su texto justo una vez, para: mejor no
// publicar que publicar una web a medio adaptar.
import fs from 'node:fs';
import path from 'node:path';

const paquete = process.env.SRV_PAQUETE;
if (!paquete) {
    console.error('falta SRV_PAQUETE: este paso lo lanza srv subir');
    process.exit(1);
}

const ANALITICA = 'https://webanalytics-api.angelgf.com.es';
const SITIO = '46bc500e-d78e-4697-a2a6-3552387ba772';

const web = path.join(paquete, 'web');
const indice = path.join(web, 'index.html');
let html = fs.readFileSync(indice, 'utf8');

function sustituir(nombre, patron, despues) {
    const veces = (html.match(new RegExp(patron.source, patron.flags.includes('g') ? patron.flags : patron.flags + 'g')) ?? []).length;
    if (veces !== 1) {
        console.error(`index.html: ${nombre}: se esperaba una vez y aparece ${veces} (¿ha cambiado el formato?)`);
        process.exit(1);
    }
    html = html.replace(patron, despues);
}

sustituir('cordova.js', /\r?\n[ \t]*<script src="cordova\.js"><\/script>/, '');
sustituir('script-src del CSP', /script-src 'self' 'unsafe-inline';/, `script-src 'self' 'unsafe-inline' ${ANALITICA};`);
sustituir('connect-src del CSP', /connect-src 'none';/, `connect-src ${ANALITICA};`);
sustituir('comentario del CSP', /<!-- Todo va dentro del APK[\s\S]*?puente de Cordova\. -->/,
    `<!-- Versión web: el mismo HTML, CSS y JS que el APK (lo adapta deploy/web.mjs al publicar).
         connect-src y script-src solo abren la analítica (WebAnalytics); dentro del APK
         connect-src queda en 'none'. -->`);
sustituir('</body>', /<\/body>/, `<script src="${ANALITICA}/tracker.js?site=${SITIO}"></script>\n</body>`);

fs.writeFileSync(indice, html);
fs.copyFileSync(path.join('playstore', 'fuentes', 'privacy-policy.html'), path.join(web, 'privacy-policy.html'));

console.log('web: index.html adaptado (sin cordova.js, CSP y tracker de WebAnalytics) y privacy-policy.html copiada');
