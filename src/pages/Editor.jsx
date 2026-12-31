import { useEffect, useRef } from "preact/hooks";
import { useTitle } from "../hooks/useTitle";
import { startEditor } from "../scripts/editor.js";
import { TabHeader, TabPanel } from "../components/editor/Tabs.jsx";
import EditorHeader from "../components/editor/EditorHeader.jsx";
import Stage from "../components/editor/Stage.jsx";
import SpritesSection from "../components/editor/SpritesList.jsx";
import SpriteInfo from "../components/editor/SpriteInfo.jsx";
import Costumes from "../components/editor/Costumes.jsx";
import Sounds from "../components/editor/Sounds.jsx";
import ExtensionsPopup from "../components/editor/ExtensionsPopup.jsx";
import "../editor.css";
import Loading from "../components/Loading.jsx";

export default function Editor() {
  useTitle("Editor");
  const blocklyDiv = useRef(null);
  const stage = useRef(null);

  useEffect(
    () => startEditor({ blocklyDiv: blocklyDiv.current, stage: stage.current }),
    []
  );

  return (
    <>
      <Loading id="editor-loading" />

      <EditorHeader />

      <div class="main">
        <div class="left-panel">
          <TabHeader />

          <TabPanel name="code">
            <div id="blocklyDiv" ref={blocklyDiv}></div>
          </TabPanel>

          <TabPanel name="costumes" class="tab-section">
            <Costumes />
          </TabPanel>

          <TabPanel name="sounds" class="tab-section">
            <Sounds />
          </TabPanel>
        </div>

        <div class="right-panel">
          <Stage stageRef={stage} />

          <SpriteInfo />

          <SpritesSection />
        </div>
      </div>

      <ExtensionsPopup />

      <xml id="toolbox" style="display: none"></xml>
    </>
  );
}
