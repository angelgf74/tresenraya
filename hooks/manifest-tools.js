#!/usr/bin/env node
/**
 * Hook after_prepare de Cordova.
 *
 * config.xml quita el permiso AD_ID que añade play-services-ads con
 * tools:node="remove", pero Cordova no declara el espacio de nombres tools en
 * el <manifest> que genera (ni siquiera con un <edit-config>), y sin él la
 * compilación falla: 'El prefijo "tools" ... no está enlazado'. Este hook lo
 * añade después de que Cordova escriba el manifiesto.
 */

const fs = require('fs');
const path = require('path');

const TOOLS = 'xmlns:tools="http://schemas.android.com/tools"';

module.exports = function (context) {
    const manifiesto = path.join(context.opts.projectRoot, 'platforms', 'android',
        'app', 'src', 'main', 'AndroidManifest.xml');
    if (!fs.existsSync(manifiesto)) {
        console.log('[manifiesto] no existe todavia, se omite.');
        return;
    }
    const xml = fs.readFileSync(manifiesto, 'utf8');
    if (xml.includes(TOOLS)) return;
    const nuevo = xml.replace(/<manifest\b/, '<manifest ' + TOOLS);
    if (nuevo === xml) throw new Error('[manifiesto] no se encuentra <manifest> en ' + manifiesto);
    fs.writeFileSync(manifiesto, nuevo, 'utf8');
    console.log('[manifiesto] declarado xmlns:tools');
};
