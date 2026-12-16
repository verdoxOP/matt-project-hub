"use client";

import { useEffect, useRef, useState } from "react";
import "@xterm/xterm/css/xterm.css";
import { useWindowFocus } from "@/lib/window-focus-context";
import {
  fitMattOSTerminal,
  getMattOSTerminal,
  getMattOSVmState,
  startMattOSVm,
  subscribeMattOSVm,
  type MattOSVmState,
} from "@/lib/mattos/mattos-vm";
import { shellFontVars } from "@/lib/hypr/shell-fonts";
import { cn } from "@/lib/utils";

// matches the px-4 / py-3 padding on the terminal container
const PADDING_X = 32;
const PADDING_Y = 24;

const STATUS_LABEL: Record<MattOSVmState["status"], string> = {
  idle: "Starting",
  downloading: "Downloading",
  booting: "Booting",
  running: "Running",
  unsupported: "Unsupported browser",
  error: "Error",
};

function useMattOSVmState(): MattOSVmState {
  const [vmState, setVmState] = useState<MattOSVmState>(getMattOSVmState);
  useEffect(() => subscribeMattOSVm(setVmState), []);
  return vmState;
}

export function MattOSApp() {
  const vmState = useMattOSVmState();
  const windowFocus = useWindowFocus();
  const isFocused = windowFocus?.isFocused ?? true;
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      void startMattOSVm(containerRef.current);
    }
  }, []);

  // Attach the singleton terminal to this window; detach (not destroy) on unmount
  useEffect(() => {
    const container = containerRef.current;
    const vm = getMattOSTerminal();
    if (!container || !vm) {
      return;
    }
    if (vm.host.parentElement !== container) {
      container.appendChild(vm.host);
    }

    const fit = () =>
      fitMattOSTerminal(container.clientWidth - PADDING_X, container.clientHeight - PADDING_Y);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(container);

    return () => {
      observer.disconnect();
      vm.host.remove();
    };
  }, [vmState.status]);

  useEffect(() => {
    if (isFocused) {
      getMattOSTerminal()?.terminal.focus();
    }
  }, [isFocused, vmState.status]);

  const isActive = vmState.status === "running" || vmState.status === "booting";
  const isFailed = vmState.status === "error" || vmState.status === "unsupported";

  return (
    <div className={cn(shellFontVars, "flex h-full flex-col bg-[#0a0a0b] text-[#ededed]")}>
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-white/[0.06] px-4 text-[12px]">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              vmState.status === "running" && "bg-[#46a758]",
              isFailed && "bg-[#e5484d]",
              !isFailed && vmState.status !== "running" && "animate-pulse bg-[#f5d90a]"
            )}
          />
          <span className="font-medium">mattOS</span>
          <span className="text-[#8b8b90]">{STATUS_LABEL[vmState.status]}</span>
        </div>
        <span className="text-[#55555a]">x86_64 · QEMU Wasm · 128 MiB</span>
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={containerRef}
          className={cn(
            "absolute inset-0 overflow-hidden px-4 py-3 transition-opacity duration-300",
            "[&_.xterm_.scrollbar]:!hidden",
            isActive ? "opacity-100" : "opacity-0"
          )}
          onMouseDown={() => getMattOSTerminal()?.terminal.focus()}
        />

        {!isActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-8 text-center">
            {!isFailed && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/15 border-t-white/70" />
            )}
            <p className="text-[13px]">{vmState.message ?? STATUS_LABEL[vmState.status]}</p>
            <p className="max-w-[360px] text-[12px] text-[#8b8b90]">
              {isFailed
                ? "Try a recent Chrome, Edge or Firefox on desktop."
                : "The emulator is about 40 MB the first time, after that it comes from cache."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
