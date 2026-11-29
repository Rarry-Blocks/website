import "@fortawesome/fontawesome-free/css/all.min.css";
import { setupSettingsButton } from "../functions/theme";
import config from "../config";

setupSettingsButton();

const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("login");

async function onLoginClick(e) {
  e.preventDefault();

  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (!username || !password) {
    alert("Please enter both username and password.");
    return;
  }

  loginButton.disabled = true;
  loginButton.dataset.origHtml = loginButton.innerHTML;
  loginButton.innerHTML = `...`;

  try {
    const response = await fetch(`${config.apiUrl}/users/login`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify({ username, password })
    });

    if (!response.ok) {
      let errText = `Request failed: ${response.status} ${response.statusText}`;
      try {
        const errJson = await response.json();

        errText = errJson.message || JSON.stringify(errJson);
      } catch {
        /* empty */
      }
      throw new Error(errText);
    }

    window.location.assign("/");
  } catch (err) {
    console.error(err);

    let data;
    try {
      data = JSON.parse(err.message).error;
    } catch {
      data = err.message;
    }

    alert("Login error: " + data);

    loginButton.disabled = false;
    loginButton.innerHTML = loginButton.dataset.origHtml;
  }
}

loginButton.addEventListener("click", onLoginClick);
