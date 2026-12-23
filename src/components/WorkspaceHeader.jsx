import Navbar from "./Navbar";

export default function WorkspaceHeader({ reviewer, title, label, tools, selection, onSelect, busy }) {
  return (
    <>
      <Navbar reviewer={reviewer} />
      <h1 id="main-content" tabIndex={-1}>{title}</h1>
      {tools && <nav aria-label={label} className="workspace-tools">
        {tools.map(([name, Icon]) => (
          <button type="button" key={name} aria-pressed={selection === name}
            onClick={() => onSelect(name)} disabled={busy}>
            <Icon aria-hidden="true" />{name}
          </button>
        ))}
      </nav>}
    </>
  );
}
