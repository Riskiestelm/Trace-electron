export function LauncherWidget() {
  return (
    <button className="launcher" onClick={() => window.traceDesktop?.openMainMenu()} aria-label="Open Trace menu">
      <span className="launcher-dot" />
      <span className="launcher-text">Trace</span>
    </button>
  );
}
