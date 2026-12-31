import { useTitle } from "../hooks/useTitle";
import "../home.css";

export default function Home() {
  useTitle("Home");
  return (
    <div class="page-home">
      <section class="about">
        <h2>What is Rarry?</h2>
        <p>
          Rarry is a web-based platform that allows to create games or projects
          using visual block-coding, powered by Blockly.
        </p>

        <h2>Features</h2>
        <div class="feature-cards">
          <div class="feature-card">
            <h3>Visual Block Editor</h3>
            <p>Write code by snapping blocks together, no typing required.</p>
            <img
              src="/icons/home/visual_block_editor_icon.png"
              style="transform: rotate(-5deg);"
            />
          </div>
          <div class="feature-card">
            <h3>Custom Extensions</h3>
            <p>
              Extend your projects with custom blocks, new categories, and
              powerful features.
            </p>
            <img
              src="/icons/home/extensions_icon.png"
              style="transform: rotate(5deg);"
            />
          </div>
          <div class="feature-card">
            <h3>Live Sharing</h3>
            <p>Work on your project with other people in real time.</p>
            <img src="/icons/home/happy_cursors.svg" />
          </div>
          <div class="feature-card">
            <h3>Themes</h3>
            <p>
              Switch between light and dark mode, or make a custom one to match
              your style.
            </p>
            <img src="/icons/home/themes_icon.svg" />
          </div>
        </div>
      </section>

      <section class="editor-preview">
        <h2>Build projects visually</h2>
        <p>
          Snap blocks together, press run, and watch your project come to life!
          All in your browser.
        </p>

        <div class="editor-mockup">
          <img
            src="/icons/home/example_project.jpg"
            alt="Rarry editor preview"
          />
        </div>
      </section>
    </div>
  );
}
