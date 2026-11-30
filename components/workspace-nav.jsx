import { Icon } from "./football";
export function WorkspaceNav({ items, active, onSelect }) {
  return (
    <>
      <div className="railLabel">Workspace</div>
      <nav aria-label="Workspace">
        {items.map(([key, label, icon]) => (
          <button
            key={key}
            className={"navitem " + (active === key ? "active" : "")}
            aria-current={active === key ? "page" : undefined}
            onClick={() => onSelect(key)}
          >
            <Icon id={icon || key} />
            {label}
          </button>
        ))}
      </nav>
    </>
  );
}
