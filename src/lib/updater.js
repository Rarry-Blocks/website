import { check } from "@tauri-apps/plugin-updater";
import { ask, message } from "@tauri-apps/plugin-dialog";

let isChecking = false;

export function startupUpdateCheck() {
  if (window.__TAURI_INTERNALS__ === undefined) return;

  setTimeout(() => {
    runUpdateCheck({ manual: false });
  }, 5000);
}

export async function runUpdateCheck({ manual }) {
  if (isChecking) {
    if (manual) {
      await message("An update check is already in progress.", {
        title: "Checking for updates",
        kind: "info"
      });
    }
    return;
  }
  isChecking = true;

  try {
    let update;
    try {
      update = await check();
    } catch (err) {
      console.warn("Update check failed:", err);
      if (manual) {
        await message(
          "Couldn't check for updates. Check your connection and try again.",
          { title: "Update check failed", kind: "error" }
        );
      }
      return;
    }

    if (!update) {
      if (manual) {
        await message("You're running the latest version of Rarry.", {
          title: "No updates available",
          kind: "info"
        });
      }
      return;
    }

    const shouldInstall = await ask(
      `Rarry ${update.version} is available (you have ${update.currentVersion}). Install it now?`,
      {
        title: "Update available",
        kind: "info",
        okLabel: "Install",
        cancelLabel: "Later"
      }
    );
    if (!shouldInstall) return;

    try {
      await update.downloadAndInstall();
      await message("Update installed. Restart Rarry to finish.", {
        title: "Update installed",
        kind: "info"
      });
    } catch (err) {
      console.error("Update install failed:", err);
      await message(
        "The update could not be installed. Please try again later.",
        { title: "Update failed", kind: "error" }
      );
    }
  } finally {
    isChecking = false;
  }
}
