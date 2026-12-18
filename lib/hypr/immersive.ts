// Immersive mode: fullscreen plus the Keyboard Lock API, so the page receives
// keys the OS normally takes (the Windows/Super key, Alt+Tab). Keyboard Lock
// only works in fullscreen and only in Chromium browsers; elsewhere immersive
// mode is plain fullscreen and Alt stays the only $mainMod.

interface KeyboardLockApi {
  lock?: (keyCodes?: string[]) => Promise<void>;
  unlock?: () => void;
}

type ModifierEvent = Pick<KeyboardEvent, "altKey" | "ctrlKey" | "metaKey">;

function keyboardApi(): KeyboardLockApi | undefined {
  if (typeof navigator === "undefined") return undefined;
  return (navigator as Navigator & { keyboard?: KeyboardLockApi }).keyboard;
}

export function supportsFullscreen(): boolean {
  return typeof document !== "undefined" && Boolean(document.documentElement.requestFullscreen);
}

export function supportsKeyboardLock(): boolean {
  return typeof keyboardApi()?.lock === "function";
}

export function isImmersiveFullscreen(): boolean {
  return typeof document !== "undefined" && document.fullscreenElement === document.documentElement;
}

// Enter fullscreen, then lock the whole keyboard. Resolves to whether the lock
// took, i.e. whether the Windows key now reaches the page.
export async function enterImmersive(): Promise<boolean> {
  await document.documentElement.requestFullscreen({ navigationUI: "hide" });
  const keyboard = keyboardApi();
  if (!keyboard?.lock) return false;
  try {
    await keyboard.lock();
    return true;
  } catch {
    return false;
  }
}

export async function exitImmersive(): Promise<void> {
  keyboardApi()?.unlock?.();
  if (document.fullscreenElement) {
    await document.exitFullscreen();
  }
}

export function releaseKeyboardLock(): void {
  keyboardApi()?.unlock?.();
}

// $mainMod: Alt always; the Windows/Super key too while the keyboard is locked.
// Ctrl never counts, so AltGr (Ctrl+Alt on Windows) keeps typing characters.
export function isModPressed(event: ModifierEvent, keyboardLocked: boolean): boolean {
  if (event.ctrlKey) return false;
  if (keyboardLocked) return event.altKey || event.metaKey;
  return event.altKey && !event.metaKey;
}
