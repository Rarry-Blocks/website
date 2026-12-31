import { useTitle } from "../hooks/useTitle";
import { useState } from "preact/hooks";
import { authRequest } from "../functions/auth";
import "../auth.css";

export default function Login() {
  useTitle("Login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();

    if (!username.trim() || !password) {
      alert("Please enter both username and password.");
      return;
    }

    setBusy(true);
    try {
      await authRequest("login", "PUT", {
        username: username.trim(),
        password
      });
      location.assign("/");
    } catch (err) {
      console.error(err);
      alert("Login error: " + err.message);
      setBusy(false);
    }
  }

  return (
    <div class="page-auth">
      <form class="info" onSubmit={onSubmit}>
        <a href="/">
          <img src="/icons/Rarry.svg" alt="Rarry logo" />
        </a>

        <h2>Login to your account</h2>
        <a href="/signup" style="text-decoration: underline">
          Or create an account
        </a>

        <p>Username</p>
        <input
          type="text"
          value={username}
          onInput={(e) => setUsername(e.currentTarget.value)}
        />

        <p>Password</p>
        <input
          type="password"
          value={password}
          onInput={(e) => setPassword(e.currentTarget.value)}
        />

        <button type="submit" disabled={busy}>
          {busy ? (
            "..."
          ) : (
            <>
              <i class="fa-solid fa-right-to-bracket"></i> Login
            </>
          )}
        </button>
      </form>
    </div>
  );
}
