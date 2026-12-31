import { Application } from "pixi.js-legacy";
import { VM } from "../components/VM.js";

export const BASE_WIDTH = 700;
export const BASE_HEIGHT = 400;

export let app = null;

export function createApp() {
  app = new Application({
    width: BASE_WIDTH,
    height: BASE_HEIGHT,
    backgroundColor: 0xffffff,
    powerPreference: "high-performance",
    autoDensity: true,
    antialias: true
  });
  app.stageWidth = BASE_WIDTH;
  app.stageHeight = BASE_HEIGHT;
}

export function destroyApp() {
  app?.destroy(true, { children: true });
  app = null;
}

export const vm = new VM();
