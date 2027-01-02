"use client";

import { CopyIconButton } from "@/components/fairtrade-client";
import { Fragment, useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/** An address may break after a slash of its path, before it breaks inside a word. */
function breakable(text: string) {
  return text.split(/(?<=[^/]\/)(?=\w)/).map((part, index) => (
    <Fragment key={index}>
      {index > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}

/** A message to send to an agent: prose in a command's box, its commands marked, copied exactly as written. */
export function CopyMessage({ message, label }: { message: string; label: string }) {
  const mounted = useSyncExternalStore(noSubscription, () => true, () => false);

  return (
    <div className="gs-message">
      <p className="gs-message-words">
        {message.split("`").map((piece, index) => (index % 2 ? <code key={index}>{piece}</code> : <Fragment key={index}>{breakable(piece)}</Fragment>))}
      </p>
      <span className="gs-message-copy">
        {mounted && <CopyIconButton value={message} label={label} size="md" className="gs-message-button" />}
      </span>
    </div>
  );
}
