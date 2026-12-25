"use client";

import "@/app/get-started.css";

import { DocCommand } from "@/components/docs/doc-command";
import { BrandMark, CopyIconButton, Tabs } from "@/components/fairtrade-client";
import { AGENTS, INSTALL } from "@/lib/landing";
import { ArrowRight } from "@peasant-labs/fairtrade/icons";
import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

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
  const id = useId();
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const lines = [...card.querySelectorAll<HTMLElement>(".cli-cmd-line")];
    const mark = () => {
      for (const line of lines) {
        if (line.scrollWidth > line.clientWidth + 1) {
          const command = [...(line.querySelector("code")?.childNodes ?? [])]
            .filter((node) => !(node instanceof Element && node.classList.contains("cli-cmd-sigil")))
            .map((node) => node.textContent)
            .join("");
          line.tabIndex = 0;
          line.setAttribute("role", "region");
          line.setAttribute("aria-label", `command: ${command}`);
        } else {
          line.removeAttribute("tabindex");
          line.removeAttribute("role");
          line.removeAttribute("aria-label");
        }
      }
    };
    const observer = new ResizeObserver(mark);
    for (const line of lines) observer.observe(line);
    return () => observer.disconnect();
  }, [platform]);

  return (
    <>
      <div ref={cardRef} className="gs" data-install-shell>
        <section className="gs-step" aria-labelledby={`${id}-install`}>
          <h3 id={`${id}-install`} className="gs-step-title">{INSTALL.install}</h3>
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
                    <DocCommand command={item.command} />
                    <p className="gs-note">{item.note}</p>
                  </div>
                ),
              }))}
            />
          </div>
        </section>
        <section className="gs-step" aria-labelledby={`${id}-open`}>
          <h3 id={`${id}-open`} className="gs-step-title">{INSTALL.open}</h3>
          <div className="gs-ways">
            <div className="gs-way">
              <h4 className="gs-way-title">{INSTALL.terminal.title}</h4>
              <DocCommand command={INSTALL.terminal.command} />
              <p className="gs-note">{INSTALL.terminal.note}</p>
            </div>
            <div className="gs-way">
              <div className="gs-way-head">
                <h4 className="gs-way-title">{INSTALL.harness.title}</h4>
                <ul className="gs-agents" aria-label="supported coding agents">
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
        </section>
      </div>
      {showGuide && <Link className="gs-guide" href={INSTALL.guide.href}>
        {INSTALL.guide.label}
        <ArrowRight aria-hidden="true" focusable="false" />
      </Link>}
    </>
  );
}
