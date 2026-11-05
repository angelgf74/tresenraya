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
