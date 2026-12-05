package agf.tresenraya;

import android.app.Activity;
import android.util.Log;

import com.google.android.play.core.review.ReviewInfo;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

import org.apache.cordova.CallbackContext;
import org.apache.cordova.CordovaPlugin;
import org.json.JSONArray;

/**
 * Pide valorar la app sin salir de ella, con la API de valoraciones de Google Play
 * (com.google.android.play:review, en android-config/build-extras.gradle).
 *
 * Acción (cordova.exec(..., "Valoracion", "pedir", [])):
 *   pedir()
 *       Lanza el flujo de valoración. Responde siempre con éxito al terminar: Google no
 *       dice si el diálogo se ha enseñado ni qué ha contestado el usuario, y decide por
 *       su cuenta cuántas veces lo enseña (una cuota que no se puede consultar).
 *
 * Solo funciona con la app instalada desde Play (o desde el canal de pruebas interno);
 * con un APK instalado a mano no aparece nada.
 *
 * Fuente de verdad: android-config/Valoracion.java. El hook copy-android-config.js lo copia
 * a platforms/android/app/src/main/java/agf/tresenraya/ antes de cada build.
 */
public class Valoracion extends CordovaPlugin {

    private static final String ETIQUETA = "Valoracion";

    @Override
    public boolean execute(String accion, JSONArray argumentos, final CallbackContext respuesta) {
        if (!"pedir".equals(accion)) {
            return false;
        }
        final Activity actividad = cordova.getActivity();
        actividad.runOnUiThread(() -> pedir(actividad, respuesta));
        return true;
    }

    private void pedir(final Activity actividad, final CallbackContext respuesta) {
        final ReviewManager gestor = ReviewManagerFactory.create(actividad);
        gestor.requestReviewFlow().addOnCompleteListener(peticion -> {
            if (!peticion.isSuccessful()) {
                Log.w(ETIQUETA, "No se pudo preparar la valoración: " + peticion.getException());
                respuesta.success();
                return;
            }
            ReviewInfo info = peticion.getResult();
            gestor.launchReviewFlow(actividad, info).addOnCompleteListener(flujo -> {
                Log.i(ETIQUETA, "Flujo de valoración terminado");
                respuesta.success();
            });
        });
    }
}
