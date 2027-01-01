import { app, BASE_WIDTH, BASE_HEIGHT } from "./core.js";
import { actions } from "./state.js";
import { spriteManager } from "../components/Sprite.js";

export const projectSettings = {
  fps: 60,
  stageWidth: BASE_WIDTH,
  stageHeight: BASE_HEIGHT,
  cloneLimit: 200,
  stageColor: "#ffffff"
};

const defaultProjectSettings = { ...projectSettings };

export const projectAPI = {
  get settings() {
    return projectSettings;
  },
  set settings(value) {
    // settings missing fall back to their defaults
    for (const [key, val] of Object.entries({
      ...defaultProjectSettings,
      ...value
    })) {
      this.updateSetting(key, val);
    }
  },
  updateSetting(key, value) {
    if (key === "stageColor" && !/^#[0-9a-f]{6}$/i.test(value)) {
      value = defaultProjectSettings.stageColor;
    }
    projectSettings[key] = value;

    if (key === "stageColor") {
      app.renderer.background.color = value;
    }

    if (key === "stageWidth" || key === "stageHeight") {
      app.stageWidth = projectSettings.stageWidth;
      app.stageHeight = projectSettings.stageHeight;
      actions.resizeStage();
    }

    if (key === "cloneLimit") {
      spriteManager.cloneLimit = value;
    }
  }
};

export function resetProjectSettings() {
  Object.assign(projectSettings, defaultProjectSettings);
}
