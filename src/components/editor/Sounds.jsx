import {
  activeSprite,
  playingSoundId,
  soundsRevision
} from "../../store/state.js";
import { currentRoom, currentSocket } from "../../engine/state.js";
import { addSoundFromFile } from "../../scripts/editor.js";
import RenameableLabel from "./RenameableLabel.jsx";
import { stopSoundPreviews, toggleSoundPreview } from "./soundPreview.js";

function share(type, data) {
  if (currentSocket && currentRoom) {
    currentSocket.emit("projectUpdate", { roomId: currentRoom, type, data });
  }
}

function renameSound(sprite, sound, newName) {
  sound.name = newName;
  soundsRevision.value++;
  share("renameSound", { spriteId: sprite.id, id: sound.id, newName });
}

function deleteSound(sprite, index) {
  const [deleted] = sprite.sounds.splice(index, 1);
  if (!deleted) return;

  if (playingSoundId.peek() === deleted.id) stopSoundPreviews();
  soundsRevision.value++;
  share("deleteSound", { spriteId: sprite.id, id: deleted.id });
}

function formatSize(dataURL = "") {
  const base64Length = dataURL.length - (dataURL.indexOf(",") + 1);
  const kb = Math.floor((base64Length * 3) / 4) / 1024;
  if (kb <= 0) return null;
  return kb < 1024 ? `${kb.toFixed(2)} KB` : `${(kb / 1024).toFixed(2)} MB`;
}

function List() {
  const sprite = activeSprite.value;
  const playing = playingSoundId.value;
  soundsRevision.value;

  return (
    <div id="sounds-list">
      {sprite?.sounds?.map((sound, index) => {
        const size = formatSize(sound.dataURL);
        return (
          <div
            class="sound-container"
            key={`${sprite.id}:${sound.id}:${index}`}
          >
            <RenameableLabel
              name={sound.name}
              onRename={(name) => renameSound(sprite, sound, name)}
            />
            <img
              src={
                playing === sound.id ? "icons/stopAudio.svg" : "icons/play.svg"
              }
              class="button play-button"
              draggable={false}
              alt="Play"
              onClick={() => toggleSoundPreview(sound)}
            />
            <img
              src="icons/trash.svg"
              class="button"
              draggable={false}
              alt="Delete"
              onClick={() => deleteSound(sprite, index)}
            />
            {size && <span class="smallLabel">{size}</span>}
          </div>
        );
      })}
    </div>
  );
}

export default function Sounds() {
  return (
    <>
      <h2>Sounds</h2>
      <List />
      <input
        type="file"
        id="sound-upload"
        accept="audio/*"
        onChange={addSoundFromFile}
      />
    </>
  );
}
