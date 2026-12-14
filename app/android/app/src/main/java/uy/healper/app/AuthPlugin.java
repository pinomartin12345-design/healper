package uy.healper.app;

import android.app.Activity;
import android.app.PendingIntent;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.ClearTokenRequest;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.Scope;
import java.util.ArrayList;
import java.util.List;

/**
 * Permiso de Google para la carpeta oculta de Healper en Drive (drive.appdata), con la cuenta del teléfono.
 * Google no deja iniciar sesión dentro de una vista web, así que el token se pide acá y se le pasa a la app.
 */
@CapacitorPlugin(name = "HealperAuth")
public class AuthPlugin extends Plugin {

    private ActivityResultLauncher<IntentSenderRequest> launcher;
    private PluginCall pending;

    @Override
    public void load() {
        launcher = getActivity().registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), result -> {
            PluginCall call = pending;
            pending = null;
            if (call == null) return;
            if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
                call.reject("El usuario canceló", "CANCELLED");
                return;
            }
            try {
                AuthorizationResult ar = Identity.getAuthorizationClient(getActivity()).getAuthorizationResultFromIntent(result.getData());
                resolveWith(call, ar);
            } catch (Exception e) {
                call.reject(String.valueOf(e.getMessage()), "ERROR", e);
            }
        });
    }

    @PluginMethod
    public void authorize(PluginCall call) {
        List<Scope> scopes = new ArrayList<>();
        try {
            JSArray arr = call.getArray("scopes");
            if (arr != null) for (Object o : arr.toList()) scopes.add(new Scope(String.valueOf(o)));
        } catch (Exception e) {
            call.reject("Permisos inválidos", "BAD_SCOPES", e);
            return;
        }
        if (scopes.isEmpty()) scopes.add(new Scope("https://www.googleapis.com/auth/drive.appdata"));
        final boolean interactive = Boolean.TRUE.equals(call.getBoolean("interactive", true));
        AuthorizationRequest req = AuthorizationRequest.builder().setRequestedScopes(scopes).build();
        Identity.getAuthorizationClient(getActivity())
            .authorize(req)
            .addOnSuccessListener(ar -> {
                if (ar.hasResolution()) {
                    if (!interactive) {
                        call.reject("Hace falta tocar para dar permiso", "NEEDS_CONSENT");
                        return;
                    }
                    PendingIntent pi = ar.getPendingIntent();
                    if (pi == null) {
                        call.reject("Google no devolvió la ventana de permiso", "ERROR");
                        return;
                    }
                    if (pending != null) pending.reject("Reemplazado por otro pedido", "CANCELLED");
                    pending = call;
                    try {
                        launcher.launch(new IntentSenderRequest.Builder(pi.getIntentSender()).build());
                    } catch (Exception e) {
                        pending = null;
                        call.reject(String.valueOf(e.getMessage()), "ERROR", e);
                    }
                } else {
                    resolveWith(call, ar);
                }
            })
            .addOnFailureListener(e -> call.reject(String.valueOf(e.getMessage()), "ERROR", e));
    }

    /** Olvida un token vencido o revocado para que el próximo pedido traiga uno nuevo. */
    @PluginMethod
    public void clearToken(PluginCall call) {
        String token = call.getString("token");
        if (token == null || token.isEmpty()) {
            call.resolve();
            return;
        }
        Identity.getAuthorizationClient(getActivity())
            .clearToken(ClearTokenRequest.builder().setToken(token).build())
            .addOnSuccessListener(v -> call.resolve())
            .addOnFailureListener(e -> call.resolve());
    }

    private void resolveWith(PluginCall call, AuthorizationResult ar) {
        String tok = ar.getAccessToken();
        if (tok == null || tok.isEmpty()) {
            call.reject("Google no devolvió el permiso", "NO_TOKEN");
            return;
        }
        JSObject r = new JSObject();
        r.put("accessToken", tok);
        r.put("expiresIn", 3300);
        call.resolve(r);
    }
}
