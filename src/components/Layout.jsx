import { useEffect } from "preact/hooks";
import { useLocation } from "preact-iso";
import { setupSettingsButton } from "../functions/theme";
import Header from "./Header.jsx";

export default function Layout({ children }) {
  const bare = /^\/(login|signup|editor)\/?$/.test(useLocation().path);

  useEffect(() => {
    setupSettingsButton();
  }, [bare]);

  return (
    <>
      {!bare && <Header />}

      {children}

      {!bare && (
        <footer>
          <p>
            &copy; 2026 Rarry. Made with ❤️ by
            <a href="https://github.com/ddededodediamante">ddededodediamante</a>
            .
          </p>
          <p>
            <a href="/credits">Credits</a> -{" "}
            <a href="https://docs.rarry.link">Documentation</a>
          </p>
        </footer>
      )}
    </>
  );
}
