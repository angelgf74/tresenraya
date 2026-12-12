# CLAUDE.md

Tres en Raya (`agf.tresenraya`): tres en raya con IA minimax para Android, con Cordova.
La app está en `www/`, la misma que se publica como versión web (ver «Publicar la versión web»).
`hooks/copy-android-config.js` copia `android-config/` a `platforms/android` antes de
cada build. Tests: `npm test`; lint: `npm run lint`. El trabajo pendiente está en `ROADMAP.md`.

## Publicar la versión web

https://tresenraya.angelgf.com.es se publica con **`srv`** (skill `servidor`), igual que el resto
de apps del servidor, desde la raíz del repo (`srv.json`) y siempre desde un commit:

    srv estado              # qué release y qué commit hay publicados
    srv subir               # ensayo: empaqueta, adapta y dice qué cambia
    srv subir --publicar    # de verdad
    srv volver              # ensayo de volver a la release anterior (luego --publicar)

El paquete lleva `www/` y el paso `deploy/web.mjs` (`pasos` en `srv.json`) lo adapta a la web sin
tocar `www/`: quita `cordova.js`, abre el CSP a WebAnalytics (`script-src` y `connect-src`), añade
su tracker y copia `playstore/fuentes/privacy-policy.html`, que Play enlaza. Si cambia el formato
de lo que parchea (el CSP, su comentario, `cordova.js` o `</body>`), el paso para la publicación.
La analítica solo va en la web: la política de privacidad lo cuenta en su apartado «Versión web».
nginx es la plantilla de srv; los logs, en el servidor: `/var/log/nginx/tresenraya.access.log`.

## Publicar en Google Play

Igual en todos los proyectos Android, con `gplay` (skill `google-play`), desde la raíz:

    gplay version --parche        # o --menor, --mayor, x.y.z
    gplay compilar                # AAB firmado y verificado en release/
    gplay subir --canal internal  # ensayo; con --publicar, de verdad

La firma la hace `gplay compilar`. El keystore está en `~/.google-play/keystores/` y su
contraseña en el Administrador de credenciales de Windows. En el proyecto no hay
contraseñas ni scripts de firma. La configuración está en `playstore/gplay.json`, las notas
en `playstore/listing/<idioma>/changelogs/<versionCode>.txt`, la ficha en
`playstore/listing/` (`gplay ficha descargar` / `publicar`) y su material de trabajo
(capturas, gráficos, política de privacidad) en `playstore/fuentes/`.

Para probar en el móvil: `gplay compilar --apk` y después `.\install-usb.ps1`, que instala
el APK más reciente de `release/` y abre la app.

## Anuncios y valoración (Android, desde la 1.0.27)

- **Público con niños → política de Familias.** En Play Console el público objetivo incluye todas
  las edades (desde 2019) y la clasificación es PEGI 3. Por eso:
  - El SDK es `play-services-ads` 25.5.0 (en `android-config/build-extras.gradle`), el único de
    Google en la lista de SDK de anuncios autocertificados de Familias; el GMA Next-Gen SDK no
    estaba en ella el 2026-12-05. La 25.x pasa a obsoleta el 30-06-2027 y se descontinúa el
    30-06-2028: migrar cuando Next-Gen entre en esa lista.
  - `www/js/anuncios.js` inicia los anuncios con `tratamientoEdad: 'CHILD'` y
    `clasificacionMaxima: 'G'` para todos: anuncios no personalizados y sin formulario de
    consentimiento (UMP con `setTagForUnderAgeOfConsent`). El botón «Privacidad de los anuncios»
    de la ayuda solo sale si UMP lo exige.
  - `config.xml` quita los permisos `AD_ID` y `ACCESS_ADSERVICES_*` que añade el SDK
    (`tools:node="remove"`); `hooks/manifest-tools.js` (after_prepare) declara `xmlns:tools` en el
    manifiesto, porque Cordova no lo hace y sin él no compila.
  - Si se cambia el público en Play Console, cambiar esto a la vez, y la política de privacidad.
- **Clases nativas propias** en `android-config/`, que copia el hook a
  `platforms/android/app/src/main/java/agf/tresenraya/`:
  - `Anuncios.java`: la misma de ScanBarCodeAGF salvo el paquete. Si se arregla algo en una, pasarlo
    a la otra.
  - `Valoracion.java`: pide valorar la app sin salir de ella (`com.google.android.play:review`). Solo
    aparece con la app instalada desde Play (vale el canal interno), y Google decide si la enseña.
- **Cuándo sale cada cosa** (`anuncios.js`, lógica pura probada en `test/anuncios.test.js`): al
  aceptar el resultado de una partida o de un torneo (`anunciosTrasPartida` en `app.js`). Tras la
  3.ª, 10.ª y 25.ª victoria contra la IA (`VictoriasParaValorar` en `localStorage`) se pide la
  valoración y esa vez no hay anuncio. Si no, el intersticial: nunca en la primera partida de la
  sesión ni en dos seguidas, 2 minutos como mínimo entre uno y otro y con probabilidad 0,3.
- **IDs de AdMob**: app `~3403813497`, banner `/8820270638`, intersticial `/5219883075`.
- **Probar sin tráfico real**: una copia instalada por USB (`install-usb.ps1`, que usa `adb install`)
  no tiene instalador registrado; `Anuncios.java` lo dice en el estado de `iniciar`
  (`sinInstalador`) y `anuncios.js` pide entonces las unidades de demostración de Google
  (`IDS_DEMO`, con el rótulo «Test Ad»). Ver o tocar anuncios reales propios cuenta como tráfico
  no válido en AdMob. La copia instalada desde Play (también la de prueba interna) lleva anuncios
  reales: ahí no se tocan, salvo que el móvil esté dado de alta como dispositivo de prueba
  (`dispositivosPrueba` en `iniciar`, con el ID que sale en `adb logcat -s Ads`). En logcat,
  `Anuncios` escribe «Instalador: …» al arrancar.
- **Banner** superpuesto abajo: la variable CSS `--alto-banner` le reserva el hueco con su alto real.
  La pantalla tiene que caber entera sin desplazar: `.game-container` mide el alto visible y lo
  único que encoge es el tablero (bloque «Todo a la vista» al final de `app.css`). Dentro de la app
  los márgenes seguros valen 0 (`html.en-app`, lo pone `app.js`), porque la WebView ya queda entre
  las barras del sistema y `env(safe-area-inset-top)` daba un hueco doble en móviles con cámara en
  pantalla. Para comprobarlo sin móvil: servir `www/` y medir a 368×708 con `--alto-banner: 57px`.
- **En la web** no hay Cordova y `anuncios.js` no hace nada. Los anuncios son vistas nativas, así
  que la CSP de `index.html` no cambia (`deploy/web.mjs` parchea su comentario «Todo va dentro del APK… puente de Cordova. -->»:
  no cambiarlo sin cambiar el paso).
- **Depurar**: `adb logcat -s Anuncios Valoracion`.
