// www/js/anuncios.js declara la global Anuncios, sin exports: se evalúa con
// `new Function` como game.js (ver helpers/cargar-juego.js). Aquí solo se prueba
// la lógica pura; lo que llama a Cordova no se ejecuta fuera del APK.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RUTA = path.join(__dirname, '..', 'www', 'js', 'anuncios.js');

function cargarAnuncios(ventana, cordova, documento) {
    const codigo = fs.readFileSync(RUTA, 'utf8');
    return new Function('window', 'cordova', 'document', codigo + '\n;return Anuncios;')(
        ventana || {}, cordova, documento);
}

// Un Cordova de mentira: responde a "iniciar" con el estado dado y apunta cada llamada.
function cordovaFalso(estadoInicio) {
    const llamadas = [];
    const cordova = {
        exec(exito, _error, servicio, accion, argumentos) {
            llamadas.push({ servicio, accion, argumentos });
            if (accion === 'iniciar') exito(estadoInicio);
        }
    };
    return { cordova, llamadas };
}

function idsPedidos(estadoInicio) {
    const { cordova, llamadas } = cordovaFalso(estadoInicio);
    const A = cargarAnuncios({ cordova }, cordova, { documentElement: { style: { setProperty() {} } } });
    A.iniciar();
    const de = (accion) => llamadas.find((l) => l.accion === accion)?.argumentos[0];
    return { A, banner: de('banner'), intersticial: de('cargarIntersticial') };
}

const NADA = { partidaDelUltimo: null, momentoDelUltimo: null };

test('intersticial: nunca en la primera partida de la sesión', () => {
    const A = cargarAnuncios();
    assert.equal(A.debeMostrarIntersticial(1, NADA, 1e9, 0, A.REGLAS), false);
});

test('intersticial: a partir de la segunda, según el azar', () => {
    const A = cargarAnuncios();
    assert.equal(A.debeMostrarIntersticial(2, NADA, 1e9, 0.29, A.REGLAS), true);
    assert.equal(A.debeMostrarIntersticial(2, NADA, 1e9, 0.3, A.REGLAS), false);
});

test('intersticial: nunca en dos partidas seguidas', () => {
    const A = cargarAnuncios();
    const ultimo = { partidaDelUltimo: 4, momentoDelUltimo: 0 };
    assert.equal(A.debeMostrarIntersticial(5, ultimo, 1e9, 0, A.REGLAS), false);
    assert.equal(A.debeMostrarIntersticial(6, ultimo, 1e9, 0, A.REGLAS), true);
});

test('intersticial: nunca antes del intervalo mínimo', () => {
    const A = cargarAnuncios();
    const ultimo = { partidaDelUltimo: 2, momentoDelUltimo: 1000 };
    const justo = 1000 + A.REGLAS.intervaloMinimoMs;
    assert.equal(A.debeMostrarIntersticial(9, ultimo, justo - 1, 0, A.REGLAS), false);
    assert.equal(A.debeMostrarIntersticial(9, ultimo, justo, 0, A.REGLAS), true);
});

test('valoración: solo en las victorias marcadas', () => {
    const A = cargarAnuncios();
    assert.deepEqual([1, 2, 3, 4, 10, 11, 25, 26].filter(A.debePedirValoracion), [3, 10, 25]);
});

test('en la web (sin Cordova) trasPartida no toca el almacén ni falla', async () => {
    const A = cargarAnuncios({});
    const datos = {};
    const almacen = { getItem: (k) => datos[k] ?? null, setItem: (k, v) => { datos[k] = v; } };
    await A.trasPartida(true, almacen);
    assert.deepEqual(datos, {});
    A.iniciar();
    assert.equal(A.hayOpcionesDePrivacidad(), false);
});

test('unidades: de demostración solo si la app no viene de una tienda', () => {
    const A = cargarAnuncios();
    assert.equal(A.idsPara({ sinInstalador: true }), A.IDS_DEMO);
    assert.equal(A.idsPara({ sinInstalador: false }), A.IDS);
    assert.equal(A.idsPara({}), A.IDS);
    assert.equal(A.idsPara(null), A.IDS);
    assert.equal(A.idsPara({ sinInstalador: 'true' }), A.IDS);
});

test('unidades: las de demostración son las de Google y no las de la cuenta', () => {
    const A = cargarAnuncios();
    for (const id of Object.values(A.IDS_DEMO)) assert.match(id, /^ca-app-pub-3940256099942544\//);
    for (const id of Object.values(A.IDS)) assert.doesNotMatch(id, /3940256099942544/);
    assert.deepEqual(Object.keys(A.IDS_DEMO), Object.keys(A.IDS));
});

test('instalada por USB: el banner y el intersticial se piden con las unidades de demostración', () => {
    const { A, banner, intersticial } = idsPedidos({ puedePedirAnuncios: true, sinInstalador: true });
    assert.equal(banner, A.IDS_DEMO.banner);
    assert.equal(intersticial, A.IDS_DEMO.intersticial);
});

test('instalada desde una tienda: se piden con las unidades reales', () => {
    const { A, banner, intersticial } = idsPedidos({ puedePedirAnuncios: true, sinInstalador: false });
    assert.equal(banner, A.IDS.banner);
    assert.equal(intersticial, A.IDS.intersticial);
});
