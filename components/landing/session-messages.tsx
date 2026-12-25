import { Mark } from "@/components/mark";
import { MESSAGES, SESSION } from "@/lib/landing";

/**
 * What people write once a session is shared, under the demo: three short
 * posts and one direct message. They are pictures of messages, so they have
 * nothing to press; they are read as one list, in the order they were sent.
 */
export function SessionMessages() {
  return (
    <ul className="lp-msgs" role="list" aria-label={MESSAGES.label}>
      {MESSAGES.items.map((message, index) => (
        <li key={index} className="lp-msg" data-kind={message.kind} data-fade>
          <div className="lp-msg-head">
            <span className="lp-msg-avatar" data-letter={message.name[0]} aria-hidden="true" />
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
