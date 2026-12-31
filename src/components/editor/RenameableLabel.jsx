import { useState } from "preact/hooks";

export default function RenameableLabel({ name, onRename }) {
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <p
          style={{ margin: 0, cursor: "pointer" }}
          onClick={() => setEditing(true)}
        >
          {name}
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <input
        type="text"
        style={{ flexGrow: 1 }}
        defaultValue={name}
        ref={(input) => {
          if (input && document.activeElement !== input) input.select();
        }}
        onBlur={(e) => {
          const next = e.currentTarget.value.trim();
          setEditing(false);
          if (next && next !== name) onRename(next);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.value = name;
          if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
        }}
      />
    </div>
  );
}
