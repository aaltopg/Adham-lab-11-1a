package com.topg.adhamlab11;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.view.View;
import android.view.Window;

import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.core.view.ViewCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "PortraitNativeDisplay")
public class PortraitNativeDisplayPlugin extends Plugin {
    private Integer previousRequestedOrientation;
    private Boolean previousStatusBarVisibility;
    private Boolean previousNavigationBarVisibility;
    private int previousSystemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_DEFAULT;
    private boolean portraitGameActive = false;

    @PluginMethod
    public void enterPortraitGame(PluginCall call) {
        updateDisplay(call, true);
    }

    @PluginMethod
    public void exitPortraitGame(PluginCall call) {
        updateDisplay(call, false);
    }

    private void updateDisplay(PluginCall call, boolean enter) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is unavailable.");
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                Window window = activity.getWindow();
                View decorView = window.getDecorView();
                WindowInsetsControllerCompat controller = new WindowInsetsControllerCompat(window, decorView);
                int statusBars = WindowInsetsCompat.Type.statusBars();
                int navigationBars = WindowInsetsCompat.Type.navigationBars();

                if (enter) {
                    if (!portraitGameActive) {
                        previousRequestedOrientation = activity.getRequestedOrientation();
                        WindowInsetsCompat rootInsets = ViewCompat.getRootWindowInsets(decorView);
                        previousStatusBarVisibility = rootInsets == null || rootInsets.isVisible(statusBars);
                        previousNavigationBarVisibility = rootInsets == null || rootInsets.isVisible(navigationBars);
                        previousSystemBarsBehavior = controller.getSystemBarsBehavior();
                    }

                    activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
                    controller.setSystemBarsBehavior(
                        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                    );
                    controller.hide(WindowInsetsCompat.Type.systemBars());
                    portraitGameActive = true;
                } else if (portraitGameActive) {
                    activity.setRequestedOrientation(
                        previousRequestedOrientation != null
                            ? previousRequestedOrientation
                            : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
                    );
                    controller.setSystemBarsBehavior(previousSystemBarsBehavior);
                    if (Boolean.TRUE.equals(previousStatusBarVisibility)) {
                        controller.show(statusBars);
                    } else {
                        controller.hide(statusBars);
                    }
                    if (Boolean.TRUE.equals(previousNavigationBarVisibility)) {
                        controller.show(navigationBars);
                    } else {
                        controller.hide(navigationBars);
                    }
                    portraitGameActive = false;
                    previousRequestedOrientation = null;
                }

                call.resolve();
            } catch (Exception error) {
                call.reject("Unable to update portrait game display mode: " + error.getMessage());
            }
        });
    }
}
