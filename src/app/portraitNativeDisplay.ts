import { Capacitor, registerPlugin } from "@capacitor/core";

type PortraitNativeDisplayPlugin = {
  enterPortraitGame(): Promise<void>;
  exitPortraitGame(): Promise<void>;
};

const portraitNativeDisplay = registerPlugin<PortraitNativeDisplayPlugin>("PortraitNativeDisplay");

export async function setPortraitNativeDisplay(active: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }

  try {
    if (active) {
      await portraitNativeDisplay.enterPortraitGame();
    } else {
      await portraitNativeDisplay.exitPortraitGame();
    }
  } catch {
    // The embedded browser orientation/fullscreen APIs remain the fallback.
  }
}
