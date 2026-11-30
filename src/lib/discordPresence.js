import { start, setActivity } from "tauri-plugin-drpc";
import { Activity, Assets, Timestamps } from "tauri-plugin-drpc/activity";

const DISCORD_APPLICATION_ID = "1576968833195843655";
const LARGE_IMAGE_KEY = "rarry-icon-512";

export async function startDiscordPresence() {
  if (window.__TAURI_INTERNALS__ === undefined) return;

  try {
    const activity = new Activity()
      .setDetails("Building in Rarry")
      .setAssets(
        new Assets().setLargeImage(LARGE_IMAGE_KEY).setLargeText("Rarry")
      )
      .setTimestamps(new Timestamps(Date.now()));

    await start(DISCORD_APPLICATION_ID);
    await setActivity(activity);
  } catch (err) {
    console.warn("Discord Rich Presence could not start:", err);
  }
}
