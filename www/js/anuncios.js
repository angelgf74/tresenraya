// ── Anuncios y valoración (solo Android) ────────────────
// Los anuncios los pone la clase nativa propia android-config/Anuncios.java con
// el SDK de Google (play-services-ads), y la petición de valoración
// android-config/Valoracion.java. En la versión web no hay Cordova: todo esto
// se queda quieto.
//
// La app tiene niños en su público (política de Familias de Play), así que
// todas las peticiones van con el tratamiento infantil (CHILD) y la
// clasificación más baja (G): anuncios no personalizados, sin ID de
// publicidad y sin formulario de consentimiento.
//
// La lógica de cuándo toca cada cosa (debeMostrarIntersticial,
// debePedirValoracion) es pura, sin DOM ni Cordova, para poder probarla en Node.

const Anuncios = (() => {
    const IDS = {
        banner:      'ca-app-pub-8600791204816041/8820270638',
        intersticial: 'ca-app-pub-8600791204816041/5219883075'
    };

    // Unidades de demostración de Google (banner adaptable e intersticial): llevan el
    // rótulo «Test Ad» y se pueden tocar. Se usan cuando la app no viene de una tienda,
    // es decir, instalada por USB para probarla: ver y tocar anuncios reales propios
    // cuenta como tráfico no válido en AdMob.
    const IDS_DEMO = {
        banner:      'ca-app-pub-3940256099942544/9214589741',
        intersticial: 'ca-app-pub-3940256099942544/1033173712'
    };

    // estadoInicio: la respuesta de "iniciar"; sinInstalador lo calcula Anuncios.java.
    // Si falta o no es true, anuncios reales.
    const idsPara = (estadoInicio) => (estadoInicio && estadoInicio.sinInstalador === true ? IDS_DEMO : IDS);

    // Nunca en la primera partida de la sesión, nunca en dos seguidas (AdMob no
    // admite más de un intersticial cada dos acciones), nunca antes de 2 minutos
    // desde el anterior y, cumplido eso, con probabilidad 0,3.
    const REGLAS = { probabilidad: 0.3, intervaloMinimoMs: 120000 };

    // Victorias contra la IA tras las que se pide valorar (una vez cada una).
    const VALORAR_TRAS = [3, 10, 25];
    const CLAVE_VICTORIAS = 'VictoriasParaValorar';

    let pedidos = false;          // banner pedido e intersticial precargado
    let estado = null;            // última respuesta de "iniciar"
    let partidas = 0;             // partidas terminadas en esta sesión
    let ultimo = { partidaDelUltimo: null, momentoDelUltimo: null };

    // ¿Se enseña el intersticial tras esta partida?
    //   partidasSesion  Partidas de la sesión contando esta (la primera es 1).
    //   ultimo          { partidaDelUltimo, momentoDelUltimo }; a null si no salió ninguno.
    //   ahora, azar     Date.now() y Math.random().
    function debeMostrarIntersticial(partidasSesion, ultimoMostrado, ahora, azar, reglas) {
        if (partidasSesion <= 1) return false;
        if (ultimoMostrado.partidaDelUltimo !== null && partidasSesion - ultimoMostrado.partidaDelUltimo <= 1) return false;
        if (ultimoMostrado.momentoDelUltimo !== null && ahora - ultimoMostrado.momentoDelUltimo < reglas.intervaloMinimoMs) return false;
        return azar < reglas.probabilidad;
    }

    // ¿Toca pedir la valoración al llegar a estas victorias contra la IA?
    const debePedirValoracion = (victorias) => VALORAR_TRAS.includes(victorias);

    const hayNativo = () => typeof window !== 'undefined' && !!window.cordova &&
        typeof cordova !== 'undefined' && typeof cordova.exec === 'function';

    function exec(servicio, accion, argumentos) {
        return new Promise((resolver) => {
            cordova.exec((r) => resolver(r), () => resolver(null), servicio, accion, argumentos || []);
        });
    }

    // Al arrancar en Android (deviceready). No bloquea el juego.
    function iniciar() {
        if (!hayNativo()) return;
        cordova.exec(alConocerEstado, () => {}, 'Anuncios', 'iniciar', [{
            tratamientoEdad: 'CHILD',
            clasificacionMaxima: 'G'
        }]);
    }

    function alConocerEstado(respuesta) {
        estado = respuesta;
        if (!respuesta || !respuesta.puedePedirAnuncios || pedidos) return;
        pedidos = true;
        const ids = idsPara(respuesta);

        // El banner va superpuesto al WebView: la página le reserva su alto real,
        // que llega en dp (igual que los px de CSS). Hasta que carga el primero no hay
        // hueco. Solo cuenta «cargado»: si falla una renovación, el SDK sigue enseñando
        // el anuncio anterior y el hueco tiene que seguir.
        cordova.exec((evento) => {
            if (!evento || evento.evento !== 'cargado') return;
            document.documentElement.style.setProperty('--alto-banner', evento.alto + 'px');
        }, () => {}, 'Anuncios', 'banner', [ids.banner]);
        cordova.exec(() => {}, () => {}, 'Anuncios', 'cargarIntersticial', [ids.intersticial]);
    }

    // Google obliga a ofrecer cambiar la respuesta cuando se pidió consentimiento.
    // Con el tratamiento infantil no se pide, pero se respeta lo que diga UMP.
    const hayOpcionesDePrivacidad = () => !!(estado && estado.opcionesPrivacidadRequeridas);

    function mostrarOpcionesDePrivacidad() {
        if (hayNativo()) cordova.exec(alConocerEstado, () => {}, 'Anuncios', 'opcionesPrivacidad', []);
    }

    // Tras aceptar el resultado de una partida. Antes que un anuncio, la
    // valoración: tras ganar a la IA, en las victorias de VALORAR_TRAS; si se
    // pide, esa vez no hay intersticial.
    async function trasPartida(victoriaContraIA, almacen) {
        partidas++;
        if (!hayNativo()) return;

        if (victoriaContraIA && almacen) {
            const victorias = (parseInt(almacen.getItem(CLAVE_VICTORIAS), 10) || 0) + 1;
            almacen.setItem(CLAVE_VICTORIAS, String(victorias));
            if (debePedirValoracion(victorias)) {
                await exec('Valoracion', 'pedir', []);
                return;
            }
        }

        if (!pedidos) return;
        const partida = partidas;
        if (!debeMostrarIntersticial(partida, ultimo, Date.now(), Math.random(), REGLAS)) return;
        const mostrado = await exec('Anuncios', 'mostrarIntersticial', []);
        if (mostrado) ultimo = { partidaDelUltimo: partida, momentoDelUltimo: Date.now() };
    }

    return {
        IDS, IDS_DEMO, REGLAS, VALORAR_TRAS,
        idsPara, debeMostrarIntersticial, debePedirValoracion,
        iniciar, trasPartida, hayOpcionesDePrivacidad, mostrarOpcionesDePrivacidad
    };
})();
