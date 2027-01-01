import { signal } from "@preact/signals";

export const projectName = signal("Untitled");
export const sprites = signal([]); 
export const activeSprite = signal(null);
export const activeTab = signal("code");

export const isRunning = signal(false);
export const isFullscreen = signal(false);

export const spriteInfoRevision = signal(0);
export const costumesRevision = signal(0);
export const soundsRevision = signal(0);
export const playingSoundId = signal(null);
export const extensionsOpen = signal(false);
export const extensionsRevision = signal(0);
export const collaborators = signal([]);
export const isHost = signal(false);
export const invitesEnabled = signal(true);

export function resetSignals() {
  projectName.value = "Untitled";
  sprites.value = [];
  activeSprite.value = null;
  activeTab.value = "code";
  isRunning.value = false;
  isFullscreen.value = false;
  playingSoundId.value = null;
  extensionsOpen.value = false;
  collaborators.value = [];
  isHost.value = false;
  invitesEnabled.value = true;
}
