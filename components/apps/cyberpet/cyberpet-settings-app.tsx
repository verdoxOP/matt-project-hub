"use client";

import { useEffect, useRef } from "react";
import { createPetBridge, petBackend } from "@/components/cyberpet/pet-backend";
import { mountSettings } from "./settings";
import "./settings.css";

// CyberPet's settings window. Opening it also brings the pet back after "Quit CyberPet".
export function CyberPetSettingsApp() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }
    if (!petBackend.isEnabled()) {
      petBackend.setEnabled(true);
    }
    return mountSettings(root, createPetBridge());
  }, []);

  return <div ref={rootRef} className="cyberpet-settings h-full" />;
}
