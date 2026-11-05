# Plan de acción — requisitos Google Play 2026/2027

Proyecto: **Tres en Raya — IA min...** (`agf.tresenraya`, Cordova; en producción, la 1.0.26 (versionCode 10026), subida de versión el 17-sep-2026)
Referencia: https://android-developers.googleblog.com/2026/08/app-quality-memory-optimization-secure-onboarding.html

## 1. Memoria dinámica / cobertura DEX — deadline **febrero 2027**

**Ya resuelto.** `minifyEnabled true` / `shrinkResources true` viven desde el inicio del
proyecto en `android-config/build-extras.gradle` (copiado a `platforms/android/` por el hook
`before_build`), no como preferencia de `config.xml`. La 1.0.25, ya publicada, se compiló con
R8 activo. Ver [[optimizacion-r8-cordova]].

No añadir `<preference name="android-minifyEnabled">` en `config.xml`: Cordova generaría un
segundo bloque `minifyEnabled` en `buildTypes.release` que choca con el de
`build-extras.gradle` y rompe el build.

Confirmado en Play Console (17/09/2026, build 10025 / 1.0.25): 1 acción recomendada pendiente,
"Mejora la memoria y el rendimiento de tu aplicación con la optimización de R8":
- "La reducción optimizada de recursos no está habilitada"
- "Actualiza tu complemento de Android para Gradle a la versión 9.0 o una posterior"

Detalle técnico:
- **Reducción optimizada de recursos**: flag `android.r8.optimizedResourceShrinking=true` en
  `gradle.properties`, disponible desde AGP 8.12. Depende de subir AGP primero (actual: 8.10.1,
  fijado por `cordova-android` 15.1.0 vía `cdv-gradle-config-defaults.json`).
- **AGP 9.0+**: exige Gradle ≥9.1.0 (actual 8.14.2), JDK 17 mínimo (ya cumplido, JDK 21), y trae
  cambios rotundos (DSL nueva obligatoria, `applicationVariants`/`variantFilter` eliminados,
  plugin Kotlin ya no necesario). **`cordova-android` no tiene ninguna versión publicada
  (última estable 15.1.0) que fije o soporte AGP 9** — forzar el override manual en `config.xml`
  (`AndroidGradlePluginVersion`) se saltaría esa validación y arriesga romper el build de
  release sin aviso.

Decisión (17/09/2026): **esperar** a que `cordova-android` publique soporte para AGP 9 antes de
tocar nada. Hay margen hasta el deadline de febrero 2027. Revisar periódicamente
`npm view cordova-android versions` / release notes; en cuanto salga, subir AGP y añadir
`android.r8.optimizedResourceShrinking=true`.

## 2. Migración segura entre dispositivos (zero-tap sign-in) — deadline **abril 2027**

Estado actual: la app no tiene sistema de login.

**No aplica.** No se requiere ninguna acción para este requisito.
