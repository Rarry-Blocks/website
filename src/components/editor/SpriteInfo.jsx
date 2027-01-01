import { activeSprite, spriteInfoRevision } from "../../store/state.js";
import { currentRoom, currentSocket } from "../../engine/state.js";

function rename(sprite, name) {
  if (name === sprite.name) return;
  sprite.name = name;
  spriteInfoRevision.value++;

  if (currentSocket && currentRoom) {
    currentSocket.emit("projectUpdate", {
      roomId: currentRoom,
      type: "renameSprite",
      data: { spriteId: sprite.id, newName: name }
    });
  }
}

function NameInput({ sprite }) {
  return (
    <input
      key={`${sprite.id}:${sprite.name}`}
      type="text"
      class="sprite-name-input"
      defaultValue={sprite.name}
      onBlur={(e) => rename(sprite, e.currentTarget.value.trim())}
      onKeyDown={(e) => {
        if (e.key === "Escape") e.currentTarget.value = sprite.name;
        if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
      }}
    />
  );
}

export default function SpriteInfo() {
  const sprite = activeSprite.value;
  spriteInfoRevision.value;

  if (!sprite) {
    return (
      <div id="sprite-info">
        <p>Select a sprite to see its properties.</p>
      </div>
    );
  }

  const { x, y, angle, scale, visible } = sprite.pixiSprite;

  return (
    <div id="sprite-info">
      <div class="name">
        <NameInput sprite={sprite} />
      </div>
      <div class="info">
        <p class="pos">
          {Math.round(x)}, {Math.round(-y)}
        </p>
        <p class="angle">{Math.round(angle)}º</p>
        <p class="size">size: {Math.round(((scale.x + scale.y) / 2) * 100)}</p>
        <p class="vis">
          <i class={`fa-solid fa-${visible ? "eye" : "eye-slash"}`}></i>
        </p>
      </div>
    </div>
  );
}
