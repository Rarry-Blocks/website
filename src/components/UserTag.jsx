import { useEffect, useRef, useState } from "preact/hooks";
import config from "../config";
import { attachAvatarChanger } from "../functions/avatar";

let cachedUser = null;

export default function UserTag() {
  const [user, setUser] = useState(cachedUser);
  const avatar = useRef(null);

  useEffect(() => {
    if (cachedUser) return;

    fetch(`${config.apiUrl}/users/me`, { credentials: "include" })
      .then((response) => {
        if (!response.ok)
          throw new Error("Failed to fetch user data: " + response.statusText);
        return response.json();
      })
      .then((data) => {
        cachedUser = data;
        setUser(data);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (user) attachAvatarChanger(avatar.current);
  }, [user?.id]);

  if (!user) {
    return (
      <a href="/login">
        <button id="login-button">
          <i class="fa-solid fa-right-to-bracket"></i>
          Login
        </button>
      </a>
    );
  }

  return (
    <div class="userTag">
      <div class="userTagAvatarWrapper">
        <img
          ref={avatar}
          id="userTagAvatar"
          src={`${config.apiUrl}/users/${user.id}/avatar`}
          alt=""
        />
      </div>
      <a href={`/user?id=${user.id}`}>{user.username}</a>
    </div>
  );
}
