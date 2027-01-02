"use client";

import "@/app/get-started.css";

import { CopyMessage } from "@/components/copy-message";
import { DocCommand } from "@/components/docs/doc-command";
import { Tabs } from "@/components/fairtrade-client";
import { INSTALL } from "@/lib/landing";
import { ArrowRight } from "@peasant-labs/fairtrade/icons";
import Link from "next/link";
import type { ReactNode } from "react";

/** One tab's two steps, each beside its name. */
function Steps({ install, open, note }: { install: ReactNode; open: ReactNode; note: string }) {
  return (
    <>
      <div className="gs-step">
        <h3 className="gs-step-title">{INSTALL.install}</h3>
        <div className="gs-command">{install}</div>
      </div>
      <div className="gs-step">
        <h3 className="gs-step-title">{INSTALL.open}</h3>
        <div className="gs-command">
          {open}
          <p className="gs-note">{note}</p>
        </div>
      </div>
    </>
  );
}

/** Install, then open a session: with an agent, or by command on the reader's system. The tab decides both steps. */
export function GetStarted({ showGuide = true }: { showGuide?: boolean } = {}) {
  const { agent, platforms, terminal, guide } = INSTALL;

  return (
    <div className="gs-frame">
      <div className="gs" data-install-shell>
        <Tabs
          aria-label={INSTALL.tabs}
          defaultTab={agent.id}
          tabs={[
            {
              id: agent.id as string,
              label: agent.label as string,
              content: (
                <Steps
                  install={<CopyMessage message={agent.install.message} label={agent.install.copy} />}
                  open={<CopyMessage message={agent.open.message} label={agent.open.copy} />}
                  note={agent.open.note}
                />
              ),
            },
            ...platforms.map((platform) => ({
              id: platform.id as string,
              label: platform.label as string,
              content: (
                <Steps
                  install={<DocCommand command={platform.command} shell={platform.shell} />}
                  open={<DocCommand command={terminal.command} shell={platform.shell} />}
                  note={terminal.note}
                />
              ),
            })),
          ]}
        />
      </div>
      {showGuide && <Link className="gs-guide" href={guide.href}>
        {guide.label}
        <ArrowRight aria-hidden="true" focusable="false" />
      </Link>}
    </div>
  );
}
