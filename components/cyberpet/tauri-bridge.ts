// The two Tauri calls the CyberPet frontends use, so the ported code reads like the original:
//   invoke("command", args)  and  listen("pet://event", handler)

export type Unlisten = () => void;

export interface TauriBridge {
  invoke: <T = unknown>(command: string, args?: Record<string, unknown>) => Promise<T>;
  listen: <T>(event: string, handler: (event: { payload: T }) => void) => Promise<Unlisten>;
}
