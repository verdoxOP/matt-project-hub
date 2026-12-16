import "./shell.css";

// Sits over the wallpaper and under the windows.
// Delete it from desktop.tsx if you'd rather show a wallpaper image instead.
export function ShellBackdrop() {
  return <div aria-hidden className="shell-backdrop pointer-events-none fixed inset-0" />;
}
