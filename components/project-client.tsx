"use client";

import { CommandBlock } from "@peasant-labs/fairtrade/ui";

export function ProjectCommand({ command, label }: { command: string; label: string }) {
  return (
    <div
      className="pj-command-scroll"
      data-command-scroll
      data-contained-overflow
      role="region"
      aria-label={`${label} command`}
      tabIndex={0}
    >
      <CommandBlock command={command} label={label} />
    </div>
  );
}
