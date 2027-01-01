import { useTitle } from "../hooks/useTitle";
import { useEffect, useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import config from "../config";
import "../userprofile.css";

export default function User() {
  useTitle("User");
  const { query } = useLocation();
  const identifier = query.id || query.username;
  const [user, setUser] = useState(null);

  useEffect(() => {
    setUser(null);
    if (!identifier) return;

    const controller = new AbortController();

    fetch(`${config.apiUrl}/users/${encodeURIComponent(identifier)}`, {
      credentials: "include",
      signal: controller.signal
    })
      .then((response) => {
        if (!response.ok) throw new Error(response.statusText);
        return response.json();
      })
      .then(setUser)
      .catch((err) => {
        if (err.name === "AbortError") return;
        console.error(err);
        alert("Could not load user: " + err.message);
      });

    return () => controller.abort();
  }, [identifier]);

  return (
    <div class="page-user">
      <div class="info">
        {user && (
          <div id="userProfile">
            <img src={`${config.apiUrl}/users/${user.id}/avatar`} alt="" />
            {user.username}
          </div>
        )}
      </div>
    </div>
  );
}
