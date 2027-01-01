import { useTitle } from "../hooks/useTitle";
import "../credits.css";

export default function Credits() {
  useTitle("Credits");
  return (
    <div class="page-credits">
      <section class="about">
        <h1>Rarry - Credits</h1>
        <p>
          Rarry is made possible thanks to the work of our developers and
          contributors. ❤️
        </p>

        <div>
          <div>
            <img src="https://github.com/ddededodediamante.png?size=64" />
            <a href="https://github.com/ddededodediamante">
              ddededodediamante - Creator & Developer
            </a>
          </div>
          <div>
            <img src="https://github.com/LordCat0.png?size=64" />
            <a href="https://github.com/LordCat0">LordCat0 - Server Hosting</a>
          </div>
        </div>

        <h3>Other cool projects</h3>
        <p>
          Here's a list of other amazing open-sourced projects that inspired
          Rarry to be created! 🎉
        </p>

        <div>
          <div>
            <img src="https://github.com/ClampProject.png?size=64" />
            <a href="https://github.com/ClampProject">ClampProject</a>
          </div>
          <div>
            <img src="https://github.com/scratchfoundation.png?size=64" />
            <a href="https://github.com/scratchfoundation">scratchfoundation</a>
          </div>
          <div>
            <img src="https://github.com/TurboWarp.png?size=64" />
            <a href="https://github.com/TurboWarp">TurboWarp</a>
          </div>
          <div>
            <img src="https://github.com/Nitro-Bolt.png?size=64" />
            <a href="https://github.com/Nitro-Bolt">NitroBolt</a>
          </div>
        </div>
      </section>
    </div>
  );
}
