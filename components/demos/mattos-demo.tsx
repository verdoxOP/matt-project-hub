"use client";

import { useEffect, useRef, useState } from "react";
import "@xterm/xterm/css/xterm.css";
import {
  fitMattOSTerminal,
  getMattOSTerminal,
  getMattOSVmState,
  startMattOSVm,
  subscribeMattOSVm,
  type MattOSVmState,
} from "@/lib/mattos/mattos-vm";
import { cn } from "@/lib/utils";

// matches the px-4 / py-3 padding on the terminal container
const PADDING_X = 32;
const PADDING_Y = 24;

const STATUS_LABEL: Record<MattOSVmState["status"], string> = {
  idle: "Ready",
  downloading: "Downloading",
  booting: "Booting",
  running: "Running",
  unsupported: "Can't run in this browser",
  error: "Something went wrong",
};

function useMattOSVmState(): MattOSVmState {
  const [vmState, setVmState] = useState<MattOSVmState>(getMattOSVmState);
  useEffect(() => subscribeMattOSVm(setVmState), []);
  return vmState;
}

function Terminal() {
  const vmState = useMattOSVmState();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) void startMattOSVm(containerRef.current);
  }, []);

  // attach the (singleton) terminal and keep it sized to the box
  useEffect(() => {
    const container = containerRef.current;
    const vm = getMattOSTerminal();
    if (!container || !vm) return;
    if (vm.host.parentElement !== container) container.appendChild(vm.host);

    const fit = () => fitMattOSTerminal(container.clientWidth - PADDING_X, container.clientHeight - PADDING_Y);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    vm.terminal.focus();
    return () => {
      observer.disconnect();
      vm.host.remove();
    };
  }, [vmState.status]);

  const isActive = vmState.status === "running" || vmState.status === "booting";
  const isFailed = vmState.status === "error" || vmState.status === "unsupported";

  return (
    <>
      <StatusBar status={vmState.status} />
      <div className="relative min-h-0 flex-1">
        <div
          ref={containerRef}
          className={cn(
            "absolute inset-0 overflow-hidden px-4 py-3 transition-opacity duration-300 [&_.xterm_.scrollbar]:!hidden",
            isActive ? "opacity-100" : "opacity-0"
          )}
          onMouseDown={() => getMattOSTerminal()?.terminal.focus()}
        />
        {!isActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-8 text-center" role="status">
            {!isFailed && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-rule border-t-text motion-reduce:animate-none" />
            )}
            <p className="text-[0.94rem]">{vmState.message ?? STATUS_LABEL[vmState.status]}</p>
            <p className="max-w-[24rem] text-[0.82rem] text-muted">
              {isFailed
                ? "Try a recent Chrome, Edge or Firefox on a desktop computer."
                : "The emulator is about 40 MB the first time. After that it loads from your cache."}
            </p>
          </div>
        )}
      </div>
    </>
  );
}

function StatusBar({ status }: { status: MattOSVmState["status"] }) {
  const isFailed = status === "error" || status === "unsupported";
  return (
    <div className="flex h-10 shrink-0 items-center justify-between border-b border-rule px-4 text-[0.82rem]">
      <span className="flex items-center gap-2">
        <span
          aria-hidden
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            status === "running" && "bg-ok",
            isFailed && "bg-[#f08a8a]",
            !isFailed && status !== "running" && "bg-muted"
          )}
        />
        <span className="font-semibold">mattOS</span>
        <span className="text-muted">{STATUS_LABEL[status]}</span>
      </span>
      <span className="text-muted">QEMU in WebAssembly, 128 MiB RAM</span>
    </div>
  );
}

// Nothing is downloaded until the visitor asks for it.
export function MattOSDemo() {
  const [started, setStarted] = useState(() => getMattOSVmState().status !== "idle");

  return (
    <div className="flex h-[min(34rem,75vh)] flex-col overflow-hidden rounded-md border border-rule bg-[#0d1219] font-mono">
      {started ? (
        <Terminal />
      ) : (
        <>
          <StatusBar status="idle" />
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center font-sans">
            <button
              type="button"
              onClick={() => setStarted(true)}
              className="rounded-[3px] bg-text px-5 py-2.5 text-[0.94rem] font-semibold text-ink transition-colors hover:bg-white"
            >
              Boot mattOS
            </button>
            <p className="max-w-[26rem] text-[0.86rem] text-muted">
              Downloads about 40 MB the first time. Once it boots, type <code className="font-mono text-text">help</code>{" "}
              to see what the shell can do. Works best on a desktop with a keyboard.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
