"use client";

import "@/app/get-started.css";

import { DocCommand } from "@/components/docs/doc-command";
import { BrandMark, CopyIconButton, Tabs } from "@/components/fairtrade-client";
import { AGENTS, INSTALL } from "@/lib/landing";
import { ArrowRight } from "@peasant-labs/fairtrade/icons";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

type PlatformId = (typeof INSTALL.platforms)[number]["id"];

/** the message as it is copied, its commands still marked, so an agent reads them exactly */
const MESSAGE = INSTALL.harness.prompt.join("\n\n");

const noSubscription = () => () => {};

function detectPlatform(): PlatformId {
  return /windows/i.test(navigator.userAgent) ? "windows" : "unix";
}

/** Two steps: install, then open a session, from the terminal or by a message to the harness. */
export function GetStarted({ showGuide = true }: { showGuide?: boolean } = {}) {
  const detected = useSyncExternalStore(noSubscription, detectPlatform, () => "unix" as const);
  const mounted = useSyncExternalStore(noSubscription, () => true, () => false);
  const [chosen, setPlatform] = useState<PlatformId | null>(null);
  const platform = chosen ?? detected;

  return (
    <div className="gs-frame">
      <div className="gs" data-install-shell>
        <div className="gs-step">
          <h3 className="gs-step-title">{INSTALL.install}</h3>
          <div className="gs-systems">
            <Tabs
              aria-label="operating system"
              value={platform}
              onChange={(chosen) => setPlatform(chosen as PlatformId)}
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
        </div>
        <div className="gs-step">
          <h3 className="gs-step-title">{INSTALL.open}</h3>
          <div className="gs-ways">
            <div className="gs-way">
              <h4 className="gs-way-title">{INSTALL.terminal.title}</h4>
              <DocCommand command={INSTALL.terminal.command} />
              <p className="gs-note">{INSTALL.terminal.note}</p>
            </div>
            <div className="gs-way">
              <div className="gs-way-head">
                <h4 className="gs-way-title">{INSTALL.harness.title}</h4>
                <ul className="gs-agents" aria-label="supported harnesses">
                  {AGENTS.list.map((agent) => (
                    <li key={agent.mark} aria-label={agent.name} title={agent.name}><BrandMark name={agent.mark} /></li>
                  ))}
                </ul>
              </div>
              <div className="gs-message">
                <div className="gs-message-words">
                  {INSTALL.harness.prompt.map((part) => (
                    <p key={part}>
                      {part.split("`").map((piece, index) => (index % 2 ? <code key={index}>{piece}</code> : piece))}
                    </p>
                  ))}
                </div>
                <span className="gs-message-copy">
                  {mounted && <CopyIconButton value={MESSAGE} label={INSTALL.harness.copy} size="md" className="gs-message-button" />}
                </span>
              </div>
              <p className="gs-note">{INSTALL.harness.note}</p>
            </div>
          </div>
        </div>
      </div>
      {showGuide && <Link className="gs-guide" href={INSTALL.guide.href}>
        {INSTALL.guide.label}
        <ArrowRight aria-hidden="true" focusable="false" />
      </Link>}
    </div>
  );
}
