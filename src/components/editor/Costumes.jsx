import { useEffect, useState } from "preact/hooks";
import { Texture } from "pixi.js-legacy";
import { activeSprite, costumesRevision } from "../../store/state.js";
import { currentRoom, currentSocket } from "../../engine/state.js";
import { addCostumeFromFile } from "../../scripts/editor.js";
import RenameableLabel from "./RenameableLabel.jsx";

function share(type, data) {
  if (currentSocket && currentRoom) {
    currentSocket.emit("projectUpdate", { roomId: currentRoom, type, data });
  }
}

function renameCostume(sprite, costume, newName) {
  costume.name = newName;
  costumesRevision.value++;
  share("renameCostume", { spriteId: sprite.id, id: costume.id, newName });
}

function deleteCostume(sprite, index) {
  const wasCurrent = sprite.currentCostume === index;
  const [deleted] = sprite.costumes.splice(index, 1);

  if (wasCurrent) {
    sprite.pixiSprite.texture = sprite.costumes[0]?.texture ?? Texture.EMPTY;
  }
  costumesRevision.value++;

  if (deleted) {
    share("deleteCostume", { spriteId: sprite.id, id: deleted.id });
  }
}

function SizeLabel({ texture }) {
  const [, setLoaded] = useState(0);

  useEffect(() => {
    const onUpdate = () => setLoaded((n) => n + 1);
    // it might have loaded since the render
    if (texture.valid) return onUpdate();
    texture.once("update", onUpdate);
    return () => texture.off("update", onUpdate);
  }, [texture]);

  return (
    <span class="smallLabel">
      {texture.valid ? `${texture.width}x${texture.height}` : "Loading..."}
    </span>
  );
}

function List() {
  const sprite = activeSprite.value;
  costumesRevision.value;

  return (
    <div id="costumes-list">
      {sprite?.costumes?.map((costume, index) => (
        <div
          class="costume-container"
          key={`${sprite.id}:${costume.id}:${index}`}
        >
          <img
            width="60"
            height="60"
            style={{ objectFit: "contain" }}
            src={costume.texture.baseTexture.resource.url}
            alt={costume.name}
          />
          <RenameableLabel
            name={costume.name}
            onRename={(name) => renameCostume(sprite, costume, name)}
          />
          <img
            src="icons/trash.svg"
            class="button"
            draggable={false}
            alt="Delete"
            onClick={() => deleteCostume(sprite, index)}
          />
          <SizeLabel texture={costume.texture.baseTexture} />
        </div>
      ))}
    </div>
  );
}

export default function Costumes() {
  return (
    <>
      <h2>Costumes</h2>
      <List />
      <input
        type="file"
        id="costume-upload"
        accept="image/*"
        onChange={addCostumeFromFile}
      />
    </>
  );
}
