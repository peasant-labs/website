import "@/app/doc-command.css";

import { CommandBlock } from "@/components/fairtrade-client";

/**
 * A copyable command, wrapped: fairtrade's CommandBlock breaks it at spaces and
 * after an address's slashes, keeps a hyphenated word whole and a pipe with the
 * word after it, and breaks inside a piece only when it alone is wider than the
 * line. Nothing scrolls out of sight, and copy takes the exact command.
 *
 * `shell={false}` leaves out the "$" for what is not typed at a shell's prompt:
 * PowerShell, a harness's slash command, or words to copy.
 */
export function DocCommand({ command, label, shell = true }: { command: string; label?: string; shell?: boolean }) {
  return (
    <div className="dx-cmd" data-shell={shell ? "true" : "false"}>
      <CommandBlock command={command} label={label ?? command} wrap />
    </div>
  );
}
