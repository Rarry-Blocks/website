import { useRef } from "preact/hooks";
import { collaborators, projectName } from "../../store/state.js";
import {
  saveProject,
  loadProject,
  openLiveShare
} from "../../scripts/editor.js";

function LiveShareButton() {
  const count = collaborators.value.length;
  return (
    <button id="liveshare-button" onClick={openLiveShare}>
      <i class="fa-solid fa-share-from-square"></i>
      {count ? `Live Share (${count})` : "Live Share"}
    </button>
  );
}

function ProjectName() {
  return (
    <input
      type="text"
      id="project-name-input"
      placeholder="Project Name"
      value={projectName.value}
      onInput={(e) => (projectName.value = e.currentTarget.value)}
    />
  );
}

export default function EditorHeader() {
  const loadInput = useRef(null);

  return (
    <header>
      <div>
        <a href="/">
          <img src="icons/Rarry.svg" alt="Rarry logo" class="logo" />
          <img src="icons/R-Rarry.svg" alt="Rarry logo" class="logo small" />
        </a>
        <button id="settings-button">
          <i class="fa-solid fa-gear"></i>
          Settings
        </button>
        <ProjectName />
      </div>
      <div>
        <button id="save-button" onClick={saveProject}>
          <i class="fa-solid fa-file-arrow-up"></i>
          Save
        </button>
        <button id="load-button" onClick={() => loadInput.current.click()}>
          <i class="fa-solid fa-file-arrow-down"></i>
          Load
        </button>
        <input
          ref={loadInput}
          type="file"
          id="load-input"
          class="hidden"
          accept=".rarry"
          onChange={loadProject}
        />
        <LiveShareButton />
      </div>
    </header>
  );
}
