import { activeTab } from "../../store/state.js";

const TABS = [
  ["code", "Code"],
  ["costumes", "Costumes"],
  ["sounds", "Sounds"]
];

export function TabHeader() {
  return (
    <div class="tab-header">
      {TABS.map(([id, label]) => (
        <button
          key={id}
          class={activeTab.value === id ? "tab-button" : "tab-button inactive"}
          data-tab={id}
          onClick={() => (activeTab.value = id)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function TabPanel({ name, class: extra = "", children }) {
  const active = activeTab.value === name ? " active" : "";
  return (
    <div id={`${name}-tab`} class={`tab-content ${extra}${active}`}>
      {children}
    </div>
  );
}
