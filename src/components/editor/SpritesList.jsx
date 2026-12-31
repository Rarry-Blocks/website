import { useEffect, useRef, useState } from "preact/hooks";
import Sortable from "sortablejs";
import { activeSprite, sprites } from "../../store/state.js";
import { spriteManager } from "../Sprite.js";
import {
  addSprite,
  deleteSprite,
  setActiveSprite
} from "../../scripts/editor.js";

function Thumbnail({ sprite }) {
  const texture = sprite.pixiSprite.texture.baseTexture;
  const [, setLoaded] = useState(0);

  useEffect(() => {
    if (texture.valid) return;
    const onLoaded = () => setLoaded((n) => n + 1);
    texture.once("loaded", onLoaded);
    return () => texture.off("loaded", onLoaded);
  }, [texture]);

  return (
    <img
      width="50"
      height="50"
      style={{ objectFit: "contain" }}
      src={texture.valid ? texture.resource?.url || "" : undefined}
      alt={sprite.name}
    />
  );
}

function List() {
  const list = useRef(null);
  const items = sprites.value;
  const active = activeSprite.value;

  useEffect(() => {
    const sortable = new Sortable(list.current, {
      swap: true,
      animation: 150,
      onEnd: () => {
        const element = list.current;
        const ids = [...element.children].map((el) => el.dataset.id);

        for (const sprite of sprites.peek()) {
          const child = element.querySelector(`[data-id="${sprite.id}"]`);
          if (child) element.appendChild(child);
        }

        spriteManager.reorder(ids);
        sprites.value = spriteManager.getOriginals();
      }
    });
    return () => sortable.destroy();
  }, []);

  return (
    <div
      id="sprites-list"
      ref={list}
      style={{ display: items.length ? "" : "none" }}
    >
      {items.map((sprite) => (
        <div
          key={sprite.id}
          data-id={sprite.id}
          class={active?.id === sprite.id ? "active" : ""}
          onClick={() => setActiveSprite(sprite)}
        >
          <Thumbnail sprite={sprite} />
        </div>
      ))}
    </div>
  );
}

export default function SpritesSection() {
  return (
    <div id="sprites-section">
      <h3>Sprites</h3>
      <List />
      <div id="sprites-section-buttons">
        <button
          id="add-sprite-button"
          class="primary"
          onClick={() => addSprite(null, true)}
        >
          <i class="fa-solid fa-plus"></i>
          Add Sprite
        </button>
        <button
          id="delete-sprite-button"
          class="danger"
          disabled={!activeSprite.value}
          onClick={() => deleteSprite(activeSprite.peek().id, true)}
        >
          <i class="fa-solid fa-xmark"></i>
          Delete Sprite
        </button>
      </div>
    </div>
  );
}
