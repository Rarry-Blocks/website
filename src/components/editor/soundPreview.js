import { playingSoundId } from "../../store/state.js";

let audio = null;

export function stopSoundPreviews() {
  audio?.pause();
  audio = null;
  playingSoundId.value = null;
}

export function toggleSoundPreview(sound) {
  const wasPlaying = playingSoundId.peek() === sound.id;
  stopSoundPreviews();
  if (wasPlaying) return;

  audio = new Audio(sound.dataURL);
  audio.addEventListener("ended", stopSoundPreviews);
  playingSoundId.value = sound.id;
  audio.play();
}
