import { Mark } from "@/components/mark";
import { MESSAGES, SESSION } from "@/lib/landing";

/**
 * What people write once a session is shared, around the demo: three short
 * posts and one direct message. They are pictures of messages, so they have
 * nothing to press; they are read as one list, in the order they were sent.
 * Two stand in a row over the demo and two under it; on a phone all four
 * follow it (app/landing.css, `.lp-msg`).
 */
export function SessionMessages() {
  return (
    <ul className="lp-msgs" role="list" aria-label={MESSAGES.label}>
      {MESSAGES.items.map((message, index) => (
        <li key={index} className="lp-msg" data-kind={message.kind} data-place={index + 1} data-fade>
          <div className="lp-msg-head">
            <span className={`lp-msg-avatar lp-msg-avatar-${message.name}`} aria-hidden="true" />
            <span className="lp-msg-name">{message.name}</span>
            {message.handle ? <span className="lp-msg-handle">{message.handle}</span> : null}
          </div>
          {message.text ? <p className="lp-msg-text">{message.text}</p> : null}
          {message.link ? (
            <div className="lp-msg-link">
              <Mark className="lp-msg-mark" />
              <span>
                <b>{SESSION.sessionTitle}</b>
                <span className="lp-msg-from">{message.link}</span>
              </span>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
