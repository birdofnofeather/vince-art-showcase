import { Fragment, type ReactNode } from "react";

/**
 * Renders `~~text~~` spans as struck-through text. The site keeps statements
 * that are no longer true on the page, crossed out, as a record of how the
 * project stood (for example, Ted's role after he went offline on 2026-11-30).
 * Screen readers hear "no longer true:" before each struck span.
 */
export const struck = (text: string): ReactNode => {
  if (!text.includes("~~")) return text;
  return text.split(/~~([\s\S]+?)~~/).map((part, i) =>
    i % 2 === 1 ? (
      <s key={i} className="decoration-1 opacity-60">
        <span className="sr-only">no longer true: </span>
        {part}
      </s>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
};
