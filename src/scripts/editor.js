import "@fortawesome/fontawesome-free/css/all.min.css";

import * as Blockly from "blockly/core";
import * as En from "blockly/msg/en";
Blockly.setLocale(En);

import.meta.glob("../blocks/**/*.js", { eager: true });
import { javascriptGenerator } from "blockly/javascript";

import { Texture } from "pixi.js-legacy";
import { io } from "socket.io-client";

import "../functions/patches/checkbox.js";
import "../functions/patches/connectionchecker.js";
import "../functions/patches/dragger.js";

import Toolbox from "../components/Toolbox.js";
import {
  darkTheme,
  getSetting,
  lightTheme,
  setupSettingsButton
} from "../functions/theme.js";
import { escapeHtml, isUrl } from "../lib/utils.js";
import { compressAudio } from "../lib/compress.js";
import { showNotification, Popup } from "../lib/popup.js";
import { startDiscordPresence } from "../lib/discordPresence.js";
import { startupUpdateCheck } from "../lib/updater.js";

import { Costume, Sound, Sprite } from "../components/Sprite.js";
import { SpriteChangeEvents } from "../functions/patches.js";
import { loadExtensionFromSource } from "../functions/extensionLoader.js";
import { runCodeWithFunctions } from "../functions/runCode.js";

import builtInExtensions from "../functions/builtInExtensions.js";
import config from "../config";
import CustomRenderer from "../functions/render.js";
import { spriteToImage } from "./editor/ui.js";
import {
  saveProject as apiSaveProject,
  loadProjectFile,
  compressData,
  decompressData
} from "./editor/project.js";
import { effect } from "@preact/signals";
import {
  projectName,
  sprites,
  activeTab,
  isRunning,
  isFullscreen,
  activeSprite as activeSpriteSignal,
  spriteInfoRevision,
  costumesRevision,
  soundsRevision,
  extensionsOpen,
  extensionsRevision,
  collaborators,
  isHost,
  invitesEnabled,
  resetSignals
} from "../store/state.js";
import { stopSoundPreviews } from "../components/editor/soundPreview.js";

import { app, vm, createApp, destroyApp } from "../engine/core.js";
import {
  projectSettings,
  projectAPI,
  resetProjectSettings
} from "../engine/settings.js";
import {
  actions,
  workspace,
  setWorkspace,
  currentSocket,
  currentRoom,
  setCurrentSocket,
  setCurrentRoom,
  penGraphics,
  createPenGraphics,
  projectVariables,
  activeSprite,
  setProjectVariables,
  setActiveSpriteState,
  deleteVariable,
  calculateBubblePosition,
  keysPressed,
  mouseButtonsPressed,
  playingSounds,
  eventRegistry,
  activeExtensions,
  resetEngineState
} from "../engine/state.js";
import { extensions, extensionBridges } from "../functions/extensionManager.js";
import { spriteManager } from "../components/Sprite.js";

// these are set by startEditor
let loadingScreen,
  currentSocketPromise,
  wrapper,
  stageContainer,
  blockRunBubble,
  snapToGrid,
  scrollbars,
  sounds,
  isDark,
  blocklyDiv,
  toolbox,
  injected,
  workspaceObserver,
  currentRunController,
  currentClickRunController,
  _activeEventThreadsCount,
  activeEventThreads,
  runningScripts,
  accumulator,
  allowedKeys,
  urlParams,
  roomId,
  ignoredEvents,
  MAX_ARRAY_ITEMS;

export function setLoading(message) {
  if (loadingScreen) {
    loadingScreen.querySelector("p").textContent = message || "Loading...";
    loadingScreen.classList.toggle("hidden", !message);
  }
}

javascriptGenerator.addReservedWords(config.reservedWords.all.join(","));

window.Blockly = Blockly;

export function updateStageRatio() {
  const targetW = projectSettings.stageWidth;
  const targetH = projectSettings.stageHeight;
  wrapper.style.aspectRatio = `${targetW} / ${targetH}`;
}

function calculateWrapperDimensions() {
  const targetW = projectSettings.stageWidth;
  const targetH = projectSettings.stageHeight;

  const parent = wrapper.parentElement;
  const isFull = parent?.classList.contains("fullscreen");

  const maxAvailableWidth = parent?.clientWidth || wrapper.clientWidth;
  if (maxAvailableWidth === 0) return null;

  let maxHeight;
  if (isFull) {
    const controls = document.getElementById("stage-controls");
    const controlsHeight = controls ? controls.offsetHeight : 0;
    maxHeight = window.innerHeight - controlsHeight;
  } else {
    maxHeight = window.innerHeight * 0.3;
  }

  let h = (maxAvailableWidth / targetW) * targetH;
  let w = maxAvailableWidth;

  if (h > maxHeight) {
    h = maxHeight;
    w = (h / targetH) * targetW;
  }

  return { width: w, height: h };
}

export function resizeCanvas() {
  if (!wrapper || !app) return;

  const targetW = projectSettings.stageWidth;
  const targetH = projectSettings.stageHeight;
  const dims = calculateWrapperDimensions();

  if (!dims || dims.width === 0 || dims.height === 0) return;

  const { width: w, height: h } = dims;
  wrapper.style.width = `${w}px`;
  wrapper.style.height = `${h}px`;
  app.renderer.resize(w, h);

  const scale = Math.min(w / targetW, h / targetH);
  app.stage.scale.set(scale);
  app.stage.x = w / 2;
  app.stage.y = h / 2;
}

Blockly.blockRendering.register("custom_zelos", CustomRenderer);

function makeUniqueName(base) {
  let name = base;
  let count = 0;

  while (Object.hasOwn(projectVariables, name)) {
    count++;
    name = `${base}${count}`;
  }

  return name;
}

async function addGlobalVariable(name, emit = false) {
  if (!name)
    name = await new Promise((resolve) =>
      Blockly.dialog.prompt("New variable name:", "", (newValue) =>
        resolve(newValue)
      )
    );
  if (!name) return;

  name = name.trim();
  // Stuff like __proto__ may do evil stuff
  if (name.startsWith("_")) {
    Blockly.dialog.alert(
      "Invalid variable name. Variables must not start with underscores."
    );
    return;
  }

  const finalName = makeUniqueName(name);
  projectVariables[finalName] = 0;

  workspace.refreshToolboxSelection();

  if (emit && currentSocket && currentRoom) {
    currentSocket.emit("projectUpdate", {
      roomId: currentRoom,
      type: "addVariable",
      data: finalName
    });
  }
}

function dynamicFunctionsCategory(workspace) {
  const xmlList = [];

  const block = document.createElement("block");
  block.setAttribute("type", "functions_definition");
  xmlList.push(block);

  const blockReturnValue = document.createElement("value");
  blockReturnValue.setAttribute("name", "VALUE");
  blockReturnValue.innerHTML =
    '<shadow type="text"><field name="TEXT">name</field></shadow>';

  const blockReturn = document.createElement("block");
  blockReturn.setAttribute("type", "functions_return");
  blockReturn.appendChild(blockReturnValue);
  xmlList.push(blockReturn);

  const sep = document.createElement("sep");
  sep.setAttribute("gap", "50");
  xmlList.push(sep);

  const defs = workspace
    .getTopBlocks(false)
    .filter((b) => b.type === "functions_definition");

  defs.forEach((defBlock) => {
    const block = document.createElement("block");
    block.setAttribute("type", "functions_call");

    const mutation = document.createElement("mutation");
    mutation.setAttribute("functionId", defBlock.functionId_);
    mutation.setAttribute("shape", defBlock.blockShape_);
    mutation.setAttribute("colour", defBlock.blockColour_);
    mutation.setAttribute("items", defBlock.argTypes_.length);
    mutation.setAttribute(
      "returntypes",
      JSON.stringify(defBlock.returnTypes_ || [])
    );

    for (let i = 0; i < defBlock.argTypes_.length; i++) {
      const item = document.createElement("item");
      item.setAttribute("type", defBlock.argTypes_[i]);
      item.setAttribute("name", defBlock.argNames_[i]);
      mutation.appendChild(item);
    }

    block.appendChild(mutation);
    xmlList.push(block);
  });

  return xmlList;
}

/**
 * Creates a sprite and sets it as the active sprite.
 * @param {string} id The ID of the sprite.
 * @param {boolean} emit Whether to emit this event to other users.
 */
export function addSprite(id, emit = false) {
  const texture = Texture.from("./icons/ddededodediamante.png", {
    crossorigin: true
  });

  const sprite = spriteManager.create({
    id,
    costumes: [new Costume({ name: "default", texture })]
  });

  if (!activeSprite) {
    setActiveSprite(sprite);
  } else {
    sprites.value = spriteManager.getOriginals();
  }

  if (emit && currentSocket && currentRoom) {
    currentSocket.emit("projectUpdate", {
      roomId: currentRoom,
      type: "addSprite",
      data: sprite.id
    });
  }

  return sprite;
}

/**
 * Deletes a sprite and all of it clones.
 * @param {string} id The ID of the sprite.
 * @param {boolean} emit Whether to emit this event to other users.
 */
export function deleteSprite(id, emit = false) {
  const sprite = spriteManager.get(id);
  if (!sprite) return;

  if (sprite.currentBubble) {
    app.stage.removeChild(sprite.currentBubble);
    sprite.currentBubble = null;
  }

  spriteManager.remove(sprite);

  if (emit && currentSocket && currentRoom) {
    currentSocket.emit("projectUpdate", {
      roomId: currentRoom,
      type: "removeSprite",
      data: id
    });
  }

  workspace.clear();

  const remaining = spriteManager.getOriginals();
  sprites.value = remaining;
  setActiveSprite(remaining[0] ?? null);
}

export function setActiveSprite(sprite) {
  sprites.value = spriteManager.getOriginals();
  if (activeSprite === sprite) return;
  setActiveSpriteState(sprite);
  hideBlockRunBubble();

  if (!sprite) return;

  Blockly.Events.disable();

  if (workspace.getToolbox()) workspace.refreshToolboxSelection();

  const xmlText =
    activeSprite?.code ||
    '<xml xmlns="https://developers.google.com/blockly/xml"></xml>';
  const xmlDom = Blockly.utils.xml.textToDom(xmlText);
  Blockly.Xml.clearWorkspaceAndLoadFromXml(xmlDom, workspace);

  Blockly.Events.enable();
}

function updateRunButtonState() {
  isRunning.value = runningScripts.length > 0 || activeEventThreads.count > 0;
}

export function stopAllScripts() {
  vm.stopAll();
  accumulator = 0;

  if (currentRunController) {
    currentRunController.abort();
    currentRunController = null;
  }

  if (currentClickRunController) {
    currentClickRunController.abort();
    currentClickRunController = null;
  }
  hideBlockRunBubble();

  runningScripts.forEach((script) => {
    if (script.type === "timeout") clearTimeout(script.id);
    else if (script.type === "interval") clearInterval(script.id);
    else if (script.type === "raf") cancelAnimationFrame(script.id);
  });
  runningScripts.length = 0;

  for (const spriteSounds of playingSounds.values()) {
    for (const audio of spriteSounds.values()) {
      audio.pause();
      audio.src = "";
      audio.load();
    }
  }
  playingSounds.clear();

  for (const k in keysPressed) delete keysPressed[k];
  for (const k in mouseButtonsPressed) delete mouseButtonsPressed[k];

  Object.values(eventRegistry).forEach((registry) => {
    if (registry instanceof Map) registry.clear();
    else if (Array.isArray(registry)) registry.length = 0;
  });

  spriteManager.getOriginals().forEach((sprite) => {
    sprite.clones.forEach((clone) => {
      spriteManager.remove(clone);
    });

    if (sprite.currentBubble) {
      sprite.currentBubble.destroy({ children: true });
      sprite.currentBubble = null;
    }
    if (sprite.sayTimeout) {
      clearTimeout(sprite.sayTimeout);
      sprite.sayTimeout = null;
    }
  });

  activeEventThreads.count = 0;

  updateRunButtonState();
}

export function stopProject() {
  stopAllScripts();
}

export async function runCode() {
  stopAllScripts();
  await new Promise((r) => requestAnimationFrame(r));

  isRunning.value = true;

  const controller = new AbortController();
  const signal = controller.signal;
  currentRunController = controller;

  let projectStartedTime = Date.now();

  try {
    for (const spriteData of spriteManager.getOriginals()) {
      const tempWorkspace = new Blockly.Workspace();

      const xmlDom = Blockly.utils.xml.textToDom(
        spriteData.code || "<xml></xml>"
      );
      Blockly.Xml.domToWorkspace(xmlDom, tempWorkspace);

      let code = "";
      javascriptGenerator.init(tempWorkspace);
      for (const block of tempWorkspace.getTopBlocks(true)) {
        const isHat =
          !block.previousConnection &&
          !block.nextConnection &&
          !block.outputConnection;
        if (isHat) code += javascriptGenerator.blockToCode(block);
      }
      code = javascriptGenerator.finish(code);

      tempWorkspace.dispose();

      runCodeWithFunctions({
        code,
        projectStartedTime,
        spriteData,
        signal
      });
    }

    eventRegistry.flag.forEach((entry) => entry.trigger());

    for (const entry of eventRegistry.timer) {
      const id = setTimeout(() => entry.trigger(), entry.value * 1000);
      runningScripts.push({ type: "timeout", id });
    }

    for (const entry of eventRegistry.interval) {
      const id = setInterval(() => entry.trigger(), entry.seconds * 1000);
      runningScripts.push({ type: "interval", id });
    }
  } catch (err) {
    console.error("Error running project:", err);
    stopAllScripts();
  }
}

function serializeExtensions() {
  return activeExtensions.map((e) => {
    // XMLs for stuff like pen and tween
    if (typeof e === "string") return e;
    const flag = e.unsandboxed ? { unsandboxed: true } : {};
    if (e.url) return { id: e.id, url: e.url, ...flag };
    return { id: e.id, code: e.code, ...flag };
  });
}

function getProject() {
  return {
    projectName: projectName.value,
    sprites: spriteManager.toJSON(),
    extensions: serializeExtensions(),
    variables: projectVariables ?? {},
    settings: projectSettings
  };
}

export async function saveProject() {
  await apiSaveProject({ ...getProject(), spriteManager: spriteManager });
}

export async function loadProject(ev) {
  const [file] = ev.target.files ?? [];
  if (!file) return;
  await loadProjectFile(file, {
    handleProjectData,
    setLoading
  });
}

async function handleProjectData(data) {
  if (!data || typeof data !== "object") {
    console.error("Invalid project data:", data);
    Blockly.dialog.alert("Invalid project data.");
    return;
  }

  setActiveSprite(null);

  try {
    if (!data.sprites && !data.extensions) {
      data = { sprites: data, extensions: [] };
    }

    projectName.value = String(data.projectName ?? "Untitled");

    if (data.extensions) {
      const toLoad = data.extensions.filter(
        (e) => !activeExtensions.some((a) => (a?.id || a) === (e?.id || e))
      );

      for (const ext of toLoad) {
        try {
          if (typeof ext === "string") addExtension(ext);
          else if (ext?.url || ext?.code) {
            await loadExtensionFromSource({
              url: ext.url,
              code: ext.code,
              id: ext.id,
              unsandboxed: ext.unsandboxed === true
            });
          }
        } catch (err) {
          console.error("Failed to load extension", ext, err);
          showNotification({
            message: `Extension "${escapeHtml(String(ext?.id ?? "unnamed"))}" was not loaded: ${escapeHtml(String(err.message))}`
          });
        }
      }
    }

    if (!Array.isArray(data.sprites)) {
      alert("No valid sprites found in project.");
      return;
    }

    spriteManager.fromJSON(data.sprites);

    if (data.variables) setProjectVariables(data.variables);
    if (data.settings) projectAPI.settings = data.settings;

    createPenGraphics();
  } catch (err) {
    console.error("Failed to load project:", err);
    alert("Something went wrong while loading the project.");
  } finally {
    setActiveSprite(spriteManager.getOriginals()[0] ?? null);
  }
}

function isXmlEmpty(input = "") {
  input = input.trim();
  return (
    input === '<xml xmlns="https://developers.google.com/blockly/xml"></xml>' ||
    input === ""
  );
}

function addExtensionButton() {
  const toolboxDiv = document.querySelector(
    "div.blocklyToolbox div.blocklyToolboxCategoryGroup"
  );
  if (!toolboxDiv) return;

  const button = document.createElement("button");
  button.innerHTML = '<i class="fa-solid fa-plus stay"></i>';
  button.id = "extensionButton";

  ["pointerdown", "mousedown", "mouseup", "click"].forEach((evt) =>
    button.addEventListener(evt, (e) => {
      e.stopPropagation();
      e.preventDefault();
    })
  );

  button.addEventListener("click", () => {
    extensionsOpen.value = true;
  });

  toolboxDiv.appendChild(button);
}

export function addExtension(id, emit = false) {
  if (activeExtensions.some((a) => (a?.id ?? a) === id)) return;

  const extension = builtInExtensions.find((e) => e?.id === id);
  if (!extension) return;

  function finalize() {
    extensionsRevision.value++;
    setTimeout(() => (extensionsOpen.value = false));

    if (emit && currentSocket && currentRoom) {
      currentSocket.emit("projectUpdate", {
        roomId: currentRoom,
        type: "addExtension",
        data: id
      });
    }
  }

  // The loader trusts shipped link extensions because they are under /extensions/.
  if (typeof extension.url === "string") {
    loadExtensionFromSource({ url: extension.url, id })
      .then(() => finalize())
      .catch((err) => {
        console.error("Error loading built-in extension:", err);
        alert("Error loading extension: " + err.message);
      });
    return;
  }

  if (typeof extension.xml !== "string") return;

  const parser = new DOMParser();
  const extDoc = parser.parseFromString(extension.xml, "text/xml");

  const category = extDoc.querySelector("category");
  toolbox.appendChild(category.cloneNode(true));
  workspace.updateToolbox(toolbox);

  activeExtensions.push(id);
  finalize();
}

function setBrowserFullscreen(enable) {
  if (enable && !document.fullscreenElement) {
    const request = document.documentElement.requestFullscreen?.();
    request?.catch(() => {});
  } else if (!enable && document.fullscreenElement) {
    const exit = document.exitFullscreen?.();
    exit?.catch(() => {});
  }
}

export function setStageFullscreen(isFull) {
  isFullscreen.value = isFull;
  if (getSetting("fullscreenPage")) setBrowserFullscreen(isFull);
}

function createSession() {
  if (currentSocketPromise) return currentSocketPromise;

  setCurrentSocket(
    io(`${config.apiUrl}/live`, {
      withCredentials: true
    })
  );

  currentSocketPromise = new Promise((resolve, reject) => {
    currentSocket.on("connect", () => {
      console.log("connected to liveshare");
      resolve(currentSocket);
    });

    currentSocket.on("connect_error", (err) => {
      console.error("Liveshare connection error:", err);
      currentSocketPromise = null;
      reject(err);
    });

    currentSocket.on("disconnect", () => {
      console.log("disconnected from liveshare");
      setCurrentSocket(null);
      currentSocketPromise = null;
      collaborators.value = [];
    });
  });

  currentSocket.on("userList", (users) => {
    collaborators.value = users;
  });
  currentSocket.on("userJoined", async ({ username, socketId }) => {
    console.log(`${username} joined to room`);
    if (isHost.value) {
      const compressedData = compressData(JSON.stringify(getProject()));
      currentSocket.emit("sendProjectData", {
        to: socketId,
        data: compressedData
      });
    }
  });

  async function optionalDecompressData(data) {
    if (data instanceof Uint8Array || data instanceof ArrayBuffer) {
      try {
        const decompressed = await decompressData(new Uint8Array(data), {
          to: "string"
        });
        return JSON.parse(decompressed);
      } catch (err) {
        throw new Error("Failed to decompress data: " + err, { cause: err });
      }
    }
    return data;
  }

  currentSocket.on("projectData", async (data) => {
    console.log("received project data from host");

    data = await optionalDecompressData(data);
    await handleProjectData(data);
  });

  currentSocket.on("projectUpdate", async ({ type, data }) => {
    data = await optionalDecompressData(data);

    switch (type) {
      case "addVariable": {
        projectVariables[data] = 0;
        break;
      }
      case "removeVariable": {
        deleteVariable(data, false);
        break;
      }
      case "addSprite": {
        addSprite(data, false);
        break;
      }
      case "renameSprite": {
        const { spriteId, newName } = data;
        const sprite = spriteManager.get(spriteId);
        if (sprite) {
          sprite.name = newName;
          spriteInfoRevision.value++;
        }
        break;
      }
      case "removeSprite": {
        deleteSprite(data, false);
        break;
      }
      case "addExtension": {
        addExtension(data, false);
        break;
      }
      case "addCostume": {
        const target = spriteManager.get(data.spriteId);
        if (!target) return;

        const texture = Texture.from(data.texture);
        target.costumes.push(
          new Costume({ name: data.name, texture, id: data.id })
        );

        if (activeSprite?.id === target.id) costumesRevision.value++;
        break;
      }
      case "addSound": {
        const target = spriteManager.get(data.spriteId);
        if (!target) return;

        target.sounds.push(
          new Sound({
            name: data.name,
            dataURL: data.dataURL,
            id: data.id
          })
        );

        if (activeSprite?.id === target.id) soundsRevision.value++;
        break;
      }
      case "renameCostume": {
        const target = spriteManager.get(data.spriteId);
        if (!target) return;

        const costume = target.costumes.find((c) => c.id === data.id);
        if (costume) costume.name = data.newName;

        if (activeSprite?.id === target.id) costumesRevision.value++;
        break;
      }
      case "deleteCostume": {
        const target = spriteManager.get(data.spriteId);
        if (!target) return;

        const wasActive = target.currentCostumeId === data.id;

        target.costumes = target.costumes.filter((c) => c.id !== data.id);

        if (wasActive) {
          target.currentCostumeId = target.costumes[0]?.id || null;
          target.applyCurrentCostume();
        }

        if (activeSprite?.id === target.id) costumesRevision.value++;
        break;
      }
      case "renameSound": {
        const target = spriteManager.get(data.spriteId);
        if (!target) return;

        const sound = target.sounds.find((s) => s.id === data.id);
        if (sound) sound.name = data.newName;

        if (activeSprite?.id === target.id) soundsRevision.value++;
        break;
      }
      case "deleteSound": {
        const target = spriteManager.get(data.spriteId);
        if (!target) return;

        target.sounds = target.sounds.filter((s) => s.id !== data.id);

        if (activeSprite?.id === target.id) soundsRevision.value++;
        break;
      }
    }
  });

  currentSocket.on("blocklyUpdate", ({ spriteId, event, from }) => {
    if (from === currentSocket?.id) return;

    if (!event || typeof event !== "object") {
      console.warn("received bad blockly update (skipping):", event);
      return;
    }

    const sprite = spriteManager.get(spriteId);
    if (!sprite) return;

    let _workspace,
      temp = false;

    if (activeSprite?.id === spriteId) {
      _workspace = workspace;
    } else {
      temp = true;
      _workspace = new Blockly.Workspace({
        readOnly: true
      });

      const xml = Blockly.utils.xml.textToDom(sprite.code || "<xml></xml>");
      Blockly.Xml.domToWorkspace(xml, _workspace);
    }

    Blockly.Events.disable();
    try {
      Blockly.Events.fromJson(event, _workspace).run(true);
    } catch (err) {
      console.error("blockly update error:", err, event);
    } finally {
      if (
        event.type === Blockly.Events.BLOCK_CHANGE &&
        event.element === "mutation"
      ) {
        updateAllFunctionCalls(workspace);
      }

      if (temp) {
        const newXml = Blockly.Xml.domToText(
          Blockly.Xml.workspaceToDom(_workspace)
        );
        sprite.code = newXml;

        _workspace.dispose();
      }

      Blockly.Events.enable();
    }
  });

  currentSocket.on("invitesStatus", ({ enabled }) => {
    invitesEnabled.value = enabled;

    const toggleInvites = document.querySelector(
      '[data-row="1"][data-col="0"]'
    );
    if (toggleInvites)
      toggleInvites.textContent = enabled
        ? "Disable Invites"
        : "Enable Invites";

    const copyLink = document.querySelector('[data-row="1"][data-col="1"]');
    if (copyLink) copyLink.disabled = !enabled;
  });

  currentSocket.on("kicked", () => {
    currentSocket.disconnect();
    showNotification({ message: "You were kicked from the room" });
  });

  return currentSocketPromise;
}

function updateUsersList() {
  const container = document.getElementById("room-users");

  // Read both first, so the effect tracks them even while the popup is closed
  const users = collaborators.value;
  const hosting = isHost.value;
  if (!container) return;

  if (users.length === 0) {
    container.innerHTML = "<i>No users connected</i>";
    return;
  }

  container.innerHTML = users
    .map((u) => {
      const canKick = hosting && !u.isHost;
      return `
        <div>
          <img src="${config.apiUrl}/users/${u.id}/avatar">
          <b>${u.isHost ? "👑 " : ""}${u.username}</b>
          ${
            canKick
              ? `<button class="kick-button danger" data-id="${u.id}">
                  <i class="fa-solid fa-xmark"></i>
                </button>`
              : ""
          }
        </div>`;
    })
    .join("");

  if (hosting) {
    container.querySelectorAll(".kick-button").forEach((btn) =>
      btn.addEventListener("click", (e) => {
        const targetUserId = e.target.dataset.id;
        if (confirm("Kick this user?"))
          currentSocket.emit("kickUser", { roomId: currentRoom, targetUserId });
      })
    );
  }
}

function sanitizeEvent(event) {
  const raw = event.toJson();
  delete raw.workspaceId;
  delete raw.recordUndo;
  return JSON.parse(JSON.stringify(raw));
}

function formatBubbleValue(value) {
  try {
    return typeof value === "object" && value !== null
      ? JSON.stringify(value)
      : String(value ?? "");
  } catch {
    return String(value);
  }
}

function appendValue(container, value, layer = 1) {
  if (Array.isArray(value)) {
    if (layer >= 2) {
      const text = document.createElement("span");
      text.textContent = `Array(${value.length})`;
      text.style.fontStyle = "italic";
      container.appendChild(text);
      return;
    }

    const items = value.slice(0, MAX_ARRAY_ITEMS);
    items.forEach((item, i) => {
      appendValue(container, item, layer + 1);
      if (i < items.length - 1) {
        container.appendChild(document.createTextNode(", "));
      }
    });

    if (value.length > MAX_ARRAY_ITEMS) {
      if (items.length > 0)
        container.appendChild(document.createTextNode(", "));
      container.appendChild(
        document.createTextNode(`+${value.length - MAX_ARRAY_ITEMS} more`)
      );
    }

    return;
  }

  if (value instanceof Error) value = value.toString();
  if (value instanceof Sprite) {
    const wrapper = document.createElement("span");
    wrapper.style.display = "inline-flex";
    wrapper.style.alignItems = "center";
    wrapper.style.gap = "4px";

    const img = spriteToImage(value);
    if (img) {
      wrapper.appendChild(img);
      container.appendChild(wrapper);
      return;
    }
  }

  const text = document.createElement("span");
  text.textContent = formatBubbleValue(value, layer);
  container.appendChild(text);
}

function showBlockRunBubble(block, value, error = false) {
  hideBlockRunBubble();
  if (!block) return;

  const svgRoot = block.getSvgRoot();
  if (!svgRoot) return;

  const rect = svgRoot.getBoundingClientRect();

  const div = document.createElement("div");
  div.className =
    error === true ? "block-run-bubble error" : "block-run-bubble";

  const content = document.createElement("div");
  content.className = "block-run-content";
  appendValue(content, value);

  const copy = document.createElement("i");
  copy.className = "fa-regular fa-copy";
  copy.title = "Copy result";
  copy.addEventListener("click", () => {
    navigator.clipboard.writeText(formatBubbleValue(value));
  });

  div.appendChild(content);
  div.appendChild(copy);
  document.body.appendChild(div);

  const gap = 16;
  div.style.left = `${rect.left + rect.width / 2}px`;
  div.style.top = `${rect.top + rect.height + gap}px`;

  blockRunBubble = div;
}

function hideBlockRunBubble() {
  if (!blockRunBubble) return;
  clearTimeout(blockRunBubble._dismissTimer);
  blockRunBubble.remove();
  blockRunBubble = null;
}

function executeClickedBlock(blockId) {
  if (!activeSprite) return;

  const block = workspace.getBlockById(blockId);
  if (!block || block.isShadow()) return;

  hideBlockRunBubble();

  const generator = javascriptGenerator;
  generator.init(workspace);

  let rawCode, functionsCode;
  try {
    rawCode = generator.blockToCode(block);

    const allBlocks = workspace.getAllBlocks(false);
    functionsCode = "";
    allBlocks.forEach((b) => {
      if (
        b.type === "functions_definition" ||
        b.type === "procedures_defnoreturn" ||
        b.type === "procedures_defreturn"
      ) {
        functionsCode += generator.blockToCode(b);
      }
    });
  } catch (err) {
    console.error(err);
    return;
  }

  let code;
  if (Array.isArray(rawCode)) {
    const [expression] = rawCode;
    rawCode = `${functionsCode}runtime.registerEvent('clickRun', null, function* (thread) {
  try {
    runtime.setClickResult((${expression}), false);
  } catch (err) {
    runtime.setClickResult(err, true);
  }
});`;
    code = generator.finish(rawCode);
  } else if (rawCode) {
    rawCode = `${functionsCode}runtime.registerEvent('clickRun', null, function* (thread) {
  try {
    ${rawCode}  } catch (err) {
    runtime.setClickResult(err, true);
  }
});`;
    code = generator.finish(rawCode);
  }

  if (currentClickRunController) {
    currentClickRunController.abort();
  }
  const controller = new AbortController();
  currentClickRunController = controller;

  runCodeWithFunctions({
    code,
    projectStartedTime: Date.now(),
    spriteData: activeSprite,
    signal: controller.signal,
    clickRunMode: true,
    onClickResult: (val, error) => {
      showBlockRunBubble(block, val, error);
    }
  });
}

function updateAllFunctionCalls(workspace) {
  const allBlocks = workspace.getAllBlocks(false);
  const defs = allBlocks.filter((b) => b.type === "functions_definition");
  const calls = allBlocks.filter((b) => b.type === "functions_call");

  Blockly.Events.disable();
  try {
    defs.forEach((def) => def.updateReturnState_());

    calls.forEach((callBlock) => {
      const def = defs.find((d) => d.functionId_ === callBlock.functionId_);
      if (!def) return;

      callBlock.matchDefinition(def);
    });
  } finally {
    Blockly.Events.enable();
  }
}

export async function openLiveShare() {
  let roomExisted = currentSocket !== null && currentRoom !== null;

  await createSession();

  function showRoomPopup() {
    const shareUrl =
      window.location.origin +
      window.location.pathname +
      `?room=${currentRoom}`;

    const invitesLabel = invitesEnabled.value
      ? "Disable Invites"
      : "Enable Invites";
    const buttons = [
      isHost.value
        ? {
            type: "button",
            label: invitesLabel,
            onClick: () => {
              const newStatus = !invitesEnabled.value;
              invitesEnabled.value = newStatus;
              currentSocket.emit("toggleInvites", {
                roomId: currentRoom,
                enabled: newStatus
              });
            }
          }
        : null,
      {
        type: "button",
        className: "primary",
        label: "Copy Link",
        disabled: !invitesEnabled.value,
        onClick: async () => {
          try {
            await navigator.clipboard.writeText(shareUrl);
            showNotification({ message: "Copied room link!" });
          } catch (e) {
            console.error("Copy failed", e);
            alert(shareUrl);
          }
        }
      },
      {
        type: "button",
        className: "danger",
        label: isHost.value ? "Close room" : "Leave room",
        onClick: (popup) => {
          showNotification({
            message: isHost.value ? "Room closed" : "Left room"
          });

          popup.hide();

          currentSocket.disconnect();
          setCurrentSocket(null);
          setCurrentRoom(null);
          isHost.value = false;
        }
      }
    ].filter(Boolean);

    const rows = [
      [
        "Users:",
        {
          type: "custom",
          html: `<div id="room-users"></div>`
        }
      ],
      buttons
    ];

    new Popup({
      title: roomExisted ? "Current Room" : "Room Created",
      rows
    }).show();

    updateUsersList();
  }

  if (!roomExisted) {
    currentSocket.emit("createRoom", {}, (res) => {
      if (res?.error) {
        console.error(res.error);
        showNotification({ message: `Error: ${res.error}` });
        return;
      }
      isHost.value = true;
      setCurrentRoom(res.roomId);
      showRoomPopup();
    });
  } else {
    showRoomPopup();
  }
}

export async function addCostumeFromFile(e) {
  const file = e.target.files[0];
  if (!file || !activeSprite) return;

  const reader = new FileReader();
  reader.onload = () => {
    const texture = Texture.from(reader.result);

    let baseName = file.name.split(".")[0];
    let uniqueName = baseName;
    let counter = 1;

    const nameExists = (name) =>
      activeSprite.costumes.some((c) => c.name === name);

    while (nameExists(uniqueName)) {
      counter++;
      uniqueName = `${baseName}_${counter}`;
    }

    const newCostume = new Costume({ name: uniqueName, texture });
    activeSprite.costumes.push(newCostume);

    if (activeSprite.pixiSprite.texture === Texture.EMPTY) {
      activeSprite.pixiSprite.texture = activeSprite.costumes[0].texture;
    }

    if (currentSocket && currentRoom) {
      const payload = {
        spriteId: activeSprite.id,
        name: newCostume.name,
        id: newCostume.id,
        texture: reader.result
      };

      const compressedData = compressData(JSON.stringify(payload));

      currentSocket.emit("projectUpdate", {
        roomId: currentRoom,
        type: "addCostume",
        data: compressedData
      });
    }

    costumesRevision.value++;
  };
  reader.readAsDataURL(file);
  e.target.value = "";
}

export async function addSoundFromFile(e) {
  const file = e.target.files[0];
  if (!file || !activeSprite) return;

  const reader = new FileReader();
  reader.onload = async () => {
    let dataURL = reader.result;
    dataURL = await compressAudio(dataURL);

    let baseName = file.name.split(".")[0];
    let uniqueName = baseName;
    let counter = 1;

    const nameExists = (name) =>
      activeSprite.sounds.some((s) => s.name === name);

    while (nameExists(uniqueName)) {
      counter++;
      uniqueName = `${baseName}_${counter}`;
    }

    const newSound = new Sound({ name: uniqueName, dataURL });
    activeSprite.sounds.push(newSound);

    if (currentSocket && currentRoom) {
      const payload = {
        spriteId: activeSprite.id,
        name: newSound.name,
        id: newSound.id,
        dataURL
      };

      const compressedData = await decompressData(JSON.stringify(payload));

      currentSocket.emit("projectUpdate", {
        roomId: currentRoom,
        type: "addSound",
        data: compressedData
      });
    }

    soundsRevision.value++;
  };

  reader.readAsDataURL(file);
  e.target.value = "";
}

export function openCustomExtensionPopup() {
  const isSharing = currentSocket && currentRoom;
  const warning =
    "⚠ Extensions run code on your device, only load ones you trust.";
  const sharingNote = isSharing
    ? "You can't add custom extensions while live sharing the project."
    : "";

  const goodbye = () => {
    extensionsOpen.value = false;
  };

  new Popup({
    title: "Custom Extensions",
    tabs: [
      {
        label: '<i class="fa-solid fa-link"></i> From link',
        rows: [
          [warning],
          [
            "Link to the extension file:",
            {
              type: "input",
              inputType: "url",
              placeholder: "https://example.com/my-extension.js",
              className: "resize-code extension-link-input"
            }
          ],
          [
            {
              type: "checkbox",
              className: "extension-unsandboxed-link"
            },
            "Run unsandboxed"
          ],
          [
            {
              type: "button",
              label: '<i class="fa-solid fa-plus"></i> Add',
              className: "primary",
              disabled: isSharing,
              onClick: async (popup) => {
                const input = popup.element.querySelector(
                  ".extension-link-input"
                );
                const url = (input?.value ?? "").trim();
                if (!url || !isUrl(url))
                  return window.alert("Please enter a valid URL.");

                const unsandboxed =
                  popup.element.querySelector(".extension-unsandboxed-link")
                    ?.checked === true;

                try {
                  popup.hide();
                  await loadExtensionFromSource({ url, unsandboxed });
                  goodbye();
                } catch (error) {
                  console.error("Error loading extension:", error);
                  alert("Error loading extension: " + error.message);
                }
              }
            },
            sharingNote
          ]
        ]
      },
      {
        label: '<i class="fa-solid fa-code"></i> Paste code',
        rows: [
          [warning],
          [
            "Extension code:",
            {
              type: "textarea",
              placeholder: "Rarry.registerExtension({ ... })",
              className: "resize-code extension-code-input"
            }
          ],
          [
            {
              type: "checkbox",
              className: "extension-unsandboxed-code"
            },
            "Run unsandboxed"
          ],
          [
            {
              type: "button",
              label: '<i class="fa-solid fa-plus"></i> Add',
              className: "primary",
              disabled: isSharing,
              onClick: async (popup) => {
                const input = popup.element.querySelector(
                  ".extension-code-input"
                );
                const code = input ? input.value : "";
                if (!code.trim()) return;

                const unsandboxed =
                  popup.element.querySelector(".extension-unsandboxed-code")
                    ?.checked === true;

                try {
                  popup.hide();
                  await loadExtensionFromSource({ code, unsandboxed });
                  goodbye();
                } catch (error) {
                  console.error("Error in extension:", error);
                  alert("Error in extension: " + error.message);
                }
              }
            },
            sharingNote
          ]
        ]
      }
    ]
  }).show();
}

/** Starts Pixi, Blockly and event handlers. */
export function startEditor({ blocklyDiv: blocklyElement, stage }) {
  const listeners = new AbortController();
  const disposers = [];
  const on = (target, type, handler) =>
    target.addEventListener(type, handler, { signal: listeners.signal });
  const watch = (fn) => disposers.push(effect(fn));

  createApp();
  spriteManager.app = app;
  createPenGraphics();

  loadingScreen = document.getElementById("editor-loading");

  setLoading("Initializing editor...");

  currentSocketPromise = null;

  wrapper = document.getElementById("stage-wrapper");
  stageContainer = stage;

  blockRunBubble = null;

  actions.resizeStage = () => {
    updateStageRatio();
    resizeCanvas();
  };
  actions.stopProject = () => stopProject();

  updateStageRatio();
  requestAnimationFrame(resizeCanvas);
  on(window, "resize", () => {
    resizeCanvas();
  });

  stageContainer.appendChild(app.view);

  snapToGrid = localStorage.getItem("snapToGrid") === "true";
  scrollbars = localStorage.getItem("scrollbars") !== "false";
  sounds = localStorage.getItem("sounds") !== "false";
  isDark = localStorage.getItem("theme") === "dark";

  blocklyDiv = blocklyElement;
  watch(() => {
    const tab = activeTab.value;
    hideBlockRunBubble();
    if (tab !== "sounds") stopSoundPreviews();
    if (tab === "code" && workspace) {
      setTimeout(() => Blockly.svgResize(workspace), 0);
    }
  });

  toolbox = document.getElementById("toolbox");
  toolbox.innerHTML = Toolbox;
  injected = Blockly.inject(blocklyDiv, {
    toolbox: toolbox,
    scrollbars,
    sounds,
    trashcan: true,
    renderer: "custom_zelos",
    theme: isDark ? darkTheme : lightTheme,
    zoom: {
      controls: true,
      wheel: true,
      startScale: getSetting("zoomStart"),
      maxScale: Math.max(getSetting("zoomMin"), getSetting("zoomMax")),
      minScale: Math.min(getSetting("zoomMin"), getSetting("zoomMax")),
      scaleSpeed: getSetting("zoomSpeed")
    },
    grid: {
      spacing: getSetting("gridSpacing"),
      length: 3,
      colour: "#7e7e7e40",
      snap: snapToGrid
    }
  });
  setWorkspace(injected);

  workspaceObserver = new ResizeObserver(() => Blockly.svgResize(workspace));
  workspaceObserver.observe(blocklyDiv);

  watch(() => {
    const visible = Boolean(activeSpriteSignal.value);
    workspace.getParentSvg().parentNode.style.display = visible ? "" : "none";
  });

  workspace.registerToolboxCategoryCallback("GLOBAL_VARIABLES", function () {
    const xmlList = [];

    const button = Blockly.utils.xml.createElement("button");
    button.setAttribute("text", "Create variable");
    button.setAttribute("callbackKey", "ADD_GLOBAL_VARIABLE");
    xmlList.push(button);

    if (Object.keys(projectVariables).length === 0) return xmlList;

    const valueShadow = Blockly.utils.xml.createElement("value");
    valueShadow.setAttribute("name", "VALUE");
    const shadow = Blockly.utils.xml.createElement("shadow");
    shadow.setAttribute("type", "math_number");
    const field = Blockly.utils.xml.createElement("field");
    field.setAttribute("name", "NUM");
    field.textContent = "0";
    shadow.appendChild(field);
    valueShadow.appendChild(shadow);

    const set = Blockly.utils.xml.createElement("block");
    set.setAttribute("type", "set_global_var");
    set.appendChild(valueShadow.cloneNode(true));
    xmlList.push(set);

    const change = Blockly.utils.xml.createElement("block");
    change.setAttribute("type", "change_global_var");
    change.appendChild(valueShadow);
    xmlList.push(change);

    for (const name in projectVariables) {
      const get = Blockly.utils.xml.createElement("block");
      get.setAttribute("type", "get_global_var");
      const varField = Blockly.utils.xml.createElement("field");
      varField.setAttribute("name", "VAR");
      varField.textContent = name;
      get.appendChild(varField);
      xmlList.push(get);
    }

    return xmlList;
  });

  workspace.registerButtonCallback(
    "ADD_GLOBAL_VARIABLE",
    async () => await addGlobalVariable(null, true)
  );

  workspace.registerToolboxCategoryCallback(
    "FUNCTIONS_CATEGORY",
    dynamicFunctionsCategory
  );

  currentRunController = null;
  currentClickRunController = null;

  _activeEventThreadsCount = 0;
  activeEventThreads = {};

  Object.defineProperty(activeEventThreads, "count", {
    get() {
      return _activeEventThreadsCount;
    },
    set(value) {
      _activeEventThreadsCount = Math.max(0, value);
      updateRunButtonState();
    }
  });

  runningScripts = [];

  accumulator = 0;

  app.ticker.add(() => {
    const mainActive =
      currentRunController && !currentRunController.signal.aborted;
    const clickActive =
      currentClickRunController && !currentClickRunController.signal.aborted;

    if (!mainActive && !clickActive) return;

    const targetFPS = projectSettings.fps || 60;
    const STEP_TIME = 1000 / targetFPS;

    accumulator += app.ticker.deltaMS;

    while (accumulator >= STEP_TIME) {
      vm.step();
      accumulator -= STEP_TIME;
    }

    if (clickActive && !mainActive && vm.threads.length === 0) {
      currentClickRunController.abort();
      currentClickRunController = null;
    }

    updateRunButtonState();
  });

  app.view.addEventListener("click", () => {
    for (const entry of eventRegistry.stageClick) {
      entry.trigger();
    }
  });

  allowedKeys = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    " ",
    "Enter",
    "Escape",
    ..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  ]);
  on(window, "keydown", (e) => {
    const key = e.key;
    if (!allowedKeys.has(key)) return;

    keysPressed[key] = true;

    if (eventRegistry.key.has("any")) {
      eventRegistry.key.get("any").forEach((entry) => entry.trigger());
    }

    if (eventRegistry.key.has(key)) {
      eventRegistry.key.get(key).forEach((entry) => entry.trigger());
    }
  });

  on(window, "keyup", (e) => {
    delete keysPressed[e.key];
  });

  on(window, "blur", () => {
    for (const key in keysPressed) {
      delete keysPressed[key];
    }
  });

  on(window, "mousedown", (e) => {
    mouseButtonsPressed[e.button] = true;
  });
  on(window, "mouseup", (e) => {
    mouseButtonsPressed[e.button] = false;
  });

  on(window, "beforeunload", (e) => {
    if (spriteManager.getOriginals().some((s) => !isXmlEmpty(s.code))) {
      e.preventDefault();
      e.returnValue = "";
      if (currentSocket) currentSocket?.disconnect?.();
    }
  });

  SpriteChangeEvents.on("scaleChanged", (sprite) => {
    if (activeSprite?.pixiSprite === sprite) spriteInfoRevision.value++;
  });

  SpriteChangeEvents.on("positionChanged", (sprite) => {
    if (activeSprite?.pixiSprite === sprite) spriteInfoRevision.value++;

    const spriteData = spriteManager
      .getAll()
      .find((s) => s?.pixiSprite === sprite);
    if (!spriteData) return;

    if (spriteData.currentBubble) {
      const { width, height } = spriteData.currentBubble;
      const pos = calculateBubblePosition(sprite, width, height);
      Object.assign(spriteData.currentBubble, pos);
    }

    const { x, y } = sprite;
    const [x0, y0] = spriteData.lastPos || [x, y];

    if (spriteData.penDown) {
      penGraphics.lineStyle(spriteData.penSize || 1, spriteData.penColor);
      penGraphics.moveTo(x0, y0);
      penGraphics.lineTo(x, y);
    }

    spriteData.lastPos = [x, y];
  });

  SpriteChangeEvents.on("textureChanged", () => {
    sprites.value = spriteManager.getOriginals();
  });

  // setup extensions stuff

  addExtensionButton();

  on(document, "fullscreenchange", () => {
    if (!document.fullscreenElement && isFullscreen.value) {
      setStageFullscreen(false);
    }
  });

  // we need to redraw when collaborators or host changes
  watch(updateUsersList);

  urlParams = new URLSearchParams(window.location.search);
  roomId = urlParams.get("room");
  if (roomId) {
    createSession();

    currentSocket.emit("joinRoom", { roomId }, (res) => {
      if (res?.error) {
        showNotification({ message: `Error: ${res.error}` });
        setActiveSprite(addSprite());
        return;
      }

      setCurrentRoom(roomId);
      isHost.value = false;

      console.log(`joined room ${roomId} successfully`);
    });
  } else {
    setActiveSprite(addSprite());
  }

  ignoredEvents = new Set([
    Blockly.Events.VIEWPORT_CHANGE,
    Blockly.Events.SELECTED,
    Blockly.Events.CLICK,
    Blockly.Events.TOOLBOX_ITEM_SELECT,
    Blockly.Events.TRASHCAN_OPEN,
    Blockly.Events.FINISHED_LOADING,
    Blockly.Events.BLOCK_FIELD_INTERMEDIATE_CHANGE,
    Blockly.Events.BLOCK_DRAG,
    Blockly.Events.THEME_CHANGE,
    Blockly.Events.BUBBLE_OPEN,
    "backpack_change"
  ]);

  workspace.addChangeListener((event) => {
    if (ignoredEvents.has(event.type) || !activeSprite)
      activeSprite.code = Blockly.Xml.domToText(
        Blockly.Xml.workspaceToDom(workspace)
      );

    if (currentSocket && currentRoom) {
      const json = sanitizeEvent(event);

      currentSocket.emit("blocklyUpdate", {
        roomId: currentRoom,
        spriteId: activeSprite.id,
        event: json
      });
    }
  });

  MAX_ARRAY_ITEMS = 7;

  workspace.addChangeListener((event) => {
    if (
      event.type !== Blockly.Events.CLICK ||
      event.targetType !== "block" ||
      !event.blockId
    )
      return;

    executeClickedBlock(event.blockId);
  });

  workspace.addChangeListener((event) => {
    if (event.type !== Blockly.Events.SELECTED) hideBlockRunBubble();
    if (event.isUiEvent || event.isBlank || event.isNull()) return;

    const newRoot = workspace.getBlockById(event?.newParentId)?.getRootBlock();
    const oldRoot = workspace.getBlockById(event?.oldParentId)?.getRootBlock();
    const blockRoot = workspace.getBlockById(event?.blockId)?.getRootBlock();

    const anyIsDefinition = [newRoot, oldRoot, blockRoot].some(
      (b) => b?.type === "functions_definition"
    );

    if (!anyIsDefinition) return;

    updateAllFunctionCalls(workspace);
  });

  workspace.updateAllFunctionCalls = () => {
    updateAllFunctionCalls(workspace);
  };

  setLoading(false);

  startDiscordPresence();

  startupUpdateCheck();

  // tools for dev :3
  if (window.location.hostname === "localhost") {
    const stageControls = document.getElementById("stage-controls");

    const devButton = document.createElement("button");
    devButton.innerHTML = '<img src="icons/devToolsIcon.png">';
    devButton.addEventListener("click", function () {
      new Popup({
        title: "Dev Tools",
        rows: [
          [
            {
              type: "button",
              label: "Console log workspace XML",
              onClick: (popup) => {
                console.log(Blockly.Xml.workspaceToDom(workspace));

                popup.hide();
              }
            }
          ]
        ]
      }).show();
    });

    stageControls.appendChild(devButton);
  }

  setupSettingsButton(workspace, projectAPI);

  return function stopEditor() {
    listeners.abort();
    disposers.forEach((dispose) => dispose());
    workspaceObserver.disconnect();
    SpriteChangeEvents.removeAllListeners();

    stopAllScripts();
    stopSoundPreviews();

    if (currentSocket) {
      currentSocket.off();
      currentSocket.disconnect();
    }
    currentSocketPromise = null;
    setCurrentSocket(null);
    setCurrentRoom(null);

    extensionBridges.forEach((bridge) => bridge.terminate());
    extensionBridges.clear();
    for (const key in extensions) delete extensions[key];
    activeExtensions.length = 0;

    spriteManager.clear();
    workspace.dispose();
    setWorkspace(null);
    destroyApp();

    document
      .querySelectorAll(".popup, .notification-container")
      .forEach((element) => element.remove());

    resetEngineState();
    resetProjectSettings();
    resetSignals();
  };
}
