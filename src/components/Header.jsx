import UserTag from "./UserTag.jsx";

export default function Header() {
  return (
    <header>
      <div>
        <a href="/">
          <img src="/icons/Rarry.svg" alt="Rarry logo" class="logo" />
          <img src="/icons/R-Rarry.svg" alt="Rarry logo" class="logo small" />
        </a>
        <a href="/editor">
          <button>
            <i class="fa-solid fa-code"></i>
            Editor
          </button>
        </a>
        <button id="settings-button">
          <i class="fa-solid fa-gear"></i>
          Settings
        </button>
      </div>
      <div>
        <UserTag />
      </div>
    </header>
  );
}
