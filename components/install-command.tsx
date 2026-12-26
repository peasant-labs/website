"use client";

import "@/app/get-started.css";

import { DocCommand } from "@/components/docs/doc-command";
import { Tabs } from "@/components/fairtrade-client";
import { INSTALL } from "@/lib/landing";
import { useState, useSyncExternalStore } from "react";

type PlatformId = (typeof INSTALL.platforms)[number]["id"];

const noSubscription = () => () => {};

function detectPlatform(): PlatformId {
  return /windows/i.test(navigator.userAgent) ? "windows" : "unix";
}

/** The install command for the reader's own system, with the other system one tab away. */
export function InstallCommand() {
  const detected = useSyncExternalStore(noSubscription, detectPlatform, () => "unix" as const);
  const [chosen, setPlatform] = useState<PlatformId | null>(null);

  return (
    <div className="gs-systems">
      <Tabs
        aria-label="operating system"
        value={chosen ?? detected}
        onChange={(platform) => setPlatform(platform as PlatformId)}
        tabs={INSTALL.platforms.map((item) => ({
          id: item.id,
          label: item.label,
          content: (
            <div className="gs-command">
              <DocCommand command={item.command} shell={item.shell} />
              <p className="gs-note">{item.note}</p>
            </div>
          ),
        }))}
      />
    </div>
  );
}
