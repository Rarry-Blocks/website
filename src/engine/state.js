import { Graphics } from "pixi.js-legacy";
import { app } from "./core.js";
import { activeSprite as activeSpriteSignal } from "../store/state.js";

// action templates, these are filled by the editor
const actionsDefault = {
  stopProject() {},
  resizeStage() {}
};
export const actions = { ...actionsDefault };

export let workspace = null;
export function setWorkspace(value) {
  workspace = value;
}

export let currentSocket = null;
export let currentRoom = null;
export function setCurrentSocket(value) {
  currentSocket = value;
}
export function setCurrentRoom(value) {
  currentRoom = value;
}

export let penGraphics;
export function createPenGraphics() {
  if (penGraphics && !penGraphics._destroyed) return;
  penGraphics = new Graphics();
  penGraphics.clear();
  app.stage.addChildAt(penGraphics, 0);
}
export let projectVariables = Object.create(null);
export let projectBlockValues = Object.create(null);
export let activeSprite = null;
export function getActiveSpriteStuff() {
  return {
    costumes: activeSprite?.costumes || [],
    sounds: activeSprite?.sounds || []
  };
}

export function setProjectVariables(value) {
  projectVariables = value;
}
export function setActiveSpriteState(value) {
  activeSprite = value;
  activeSpriteSignal.value = value;
}

export function deleteVariable(name, emit = false) {
  if (!Object.hasOwn(projectVariables, name)) return;

  delete projectVariables[name];
  workspace.refreshToolboxSelection();

  if (emit && currentSocket && currentRoom) {
    currentSocket.emit("projectUpdate", {
      roomId: currentRoom,
      type: "removeVariable",
      data: name
    });
  }
}

export function calculateBubblePosition(
  sprite,
  bubbleWidth,
  bubbleHeight,
  tailHeight = 15
) {
  let bubbleX = sprite.x - bubbleWidth / 2;
  let bubbleY = sprite.y - sprite.height / 2 - bubbleHeight - tailHeight;

  bubbleX = Math.max(
    Math.min(bubbleX, app.stageWidth / 2),
    -app.stageWidth / 2 - bubbleWidth
  );
  bubbleY = Math.max(
    Math.min(bubbleY, app.stageHeight / 2 - bubbleHeight),
    -app.stageHeight / 2
  );

  return { x: bubbleX, y: bubbleY };
}

export const keysPressed = {};
export const mouseButtonsPressed = {};
export const playingSounds = new Map();

export const eventRegistry = {
  flag: [],
  clone: [],
  key: new Map(),
  stageClick: [],
  timer: [],
  interval: [],
  custom: new Map()
};

export const activeExtensions = [];

export function resetEngineState() {
  Object.assign(actions, actionsDefault);
  projectVariables = Object.create(null);
  projectBlockValues = Object.create(null);
  penGraphics = null;
  setActiveSpriteState(null);
}
