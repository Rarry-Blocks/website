import { useState } from "preact/hooks";
import { render } from "preact";
import { LocationProvider, Router, Route, lazy } from "preact-iso";
import Loading from "./components/Loading.jsx";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import "./index.css";

const Credits = lazy(() => import("./pages/Credits.jsx"));
const Login = lazy(() => import("./pages/Login.jsx"));
const Signup = lazy(() => import("./pages/Signup.jsx"));
const User = lazy(() => import("./pages/User.jsx"));
const Editor = lazy(() => import("./pages/Editor.jsx"));

if (window.__TAURI_INTERNALS__ !== undefined) {
  document.documentElement.classList.add("tauri");
}

function Routes() {
  const [loading, setLoading] = useState(false);

  return (
    <>
      {loading && <Loading id="main-loading" />}

      <Router
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
      >
        <Route path="/" component={Home} />
        <Route path="/credits" component={Credits} />
        <Route path="/login" component={Login} />
        <Route path="/signup" component={Signup} />
        <Route path="/user" component={User} />
        <Route path="/editor" component={Editor} />
        <Route default component={Home} />
      </Router>
    </>
  );
}

function App() {
  return (
    <LocationProvider>
      <Layout>
        <Routes />
      </Layout>
    </LocationProvider>
  );
}

render(<App />, document.getElementById("root"));
