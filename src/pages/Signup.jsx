import { useTitle } from "../hooks/useTitle";
import { useState } from "preact/hooks";
import { authRequest } from "../functions/auth";
import "../auth.css";

function usernameError(value) {
  if (value.length < 3 || value.length > 20)
    return "Must be between 3 and 20 characters long";
  if (!/^[a-zA-Z0-9_-]+$/.test(value))
    return "Only letters, numbers, underscores (_) and dashes (-) are allowed";
  if (!/[a-zA-Z]/.test(value))
    return "Username must contain at least one letter (a-z or A-Z)";
  return "";
}

function passwordError(value) {
  if (value.length < 8 || value.length > 50)
    return "Must be between 8 and 50 characters long";
  return "";
}

function Field({ label, type, value, error, onValue }) {
  const state = value.trim() ? (error ? "input-invalid" : "input-valid") : "";

  return (
    <>
      <p>{label}</p>
      <input
        type={type}
        class={state}
        value={value}
        onInput={(e) => onValue(e.currentTarget.value)}
      />
      {state === "input-invalid" && <div class="input-error">{error}</div>}
    </>
  );
}

export default function Signup() {
  useTitle("Sign up");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const nameError = usernameError(username.trim());
  const passError = passwordError(password.trim());

  async function onSubmit(e) {
    e.preventDefault();
    if (nameError || passError) return;

    setBusy(true);
    try {
      await authRequest("create", "POST", {
        username: username.trim(),
        password: password.trim()
      });
      location.assign("/");
    } catch (err) {
      console.error(err);
      alert("Sign up error: " + err.message);
      setBusy(false);
    }
  }

  return (
    <div class="page-auth">
      <form class="info" onSubmit={onSubmit}>
        <a href="/">
          <img src="/icons/Rarry.svg" alt="Rarry logo" class="logo" />
        </a>

        <h2>Create a new account</h2>
        <a href="/login" style="text-decoration: underline">
          Or login to existing account
        </a>

        <Field
          label="Username"
          type="text"
          value={username}
          error={nameError}
          onValue={setUsername}
        />
        <Field
          label="Password"
          type="password"
          value={password}
          error={passError}
          onValue={setPassword}
        />

        <button type="submit" disabled={busy || !!nameError || !!passError}>
          {busy ? (
            "..."
          ) : (
            <>
              <i class="fa-solid fa-right-to-bracket"></i> Sign up
            </>
          )}
        </button>
      </form>
    </div>
  );
}
