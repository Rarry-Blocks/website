import { useLayoutEffect } from "preact/hooks";
import { isFullscreen, isRunning } from "../../store/state.js";
import { actions } from "../../engine/state.js";
import {
  runCode,
  stopAllScripts,
  setStageFullscreen
} from "../../scripts/editor.js";

function StageControls() {
  const full = isFullscreen.value;
  return (
    <div id="stage-controls">
      <button
        id="run-button"
        class={isRunning.value ? "active" : ""}
        onClick={runCode}
      >
        <img src="icons/flag.svg" alt="Run" />
      </button>
      <button id="stop-button" onClick={stopAllScripts}>
        <img src="icons/stop.svg" alt="Stop" />
      </button>
      <button id="fullscreen-button" onClick={() => setStageFullscreen(!full)}>
        <img
          src={full ? "icons/smallscreen.svg" : "icons/fullscreen.svg"}
          alt="Fullscreen"
        />
      </button>
    </div>
  );
}

export default function Stage({ stageRef }) {
  const full = isFullscreen.value;

  useLayoutEffect(() => actions.resizeStage(), [full]);

  return (
    <div id="stage-div" class={full ? "fullscreen" : ""}>
      <StageControls />
      <div id="stage-wrapper">
        <div id="stage" ref={stageRef}></div>
      </div>
    </div>
  );
}
