import { extensionsOpen, extensionsRevision } from "../../store/state.js";
import { activeExtensions } from "../../engine/state.js";
import builtInExtensions from "../../functions/builtInExtensions.js";
import {
  addExtension,
  openCustomExtensionPopup
} from "../../scripts/editor.js";

export default function ExtensionsPopup() {
  const open = extensionsOpen.value;
  extensionsRevision.value;

  const isAdded = (id) => activeExtensions.some((a) => (a?.id ?? a) === id);

  return (
    <div
      class={open ? "extensions-popup" : "extensions-popup hidden"}
      id="extensions-popup"
    >
      <header>
        <h2>Extensions List</h2>
        <button
          id="extensions-custom-button"
          class="orange"
          onClick={openCustomExtensionPopup}
        >
          <i class="fa-solid fa-plus"></i>
          Load Custom
        </button>
        <button class="danger" onClick={() => (extensionsOpen.value = false)}>
          <i class="fa-solid fa-xmark"></i>
          Close
        </button>
      </header>

      <div class="extensions-list">
        {builtInExtensions
          .filter((e) => e?.id)
          .map((extension) => (
            <div key={extension.id}>
              <h2>{extension.name ?? "Extension Name"}</h2>
              <img src={`./icons/extensions/${extension.id}.svg`} alt="" />
              <button
                disabled={isAdded(extension.id)}
                onClick={() => addExtension(extension.id, true)}
              >
                Add
              </button>
            </div>
          ))}
      </div>
    </div>
  );
}
