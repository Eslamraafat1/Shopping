import { ViewTransition, type ReactNode } from 'react';

/** Between pages the carriage doors close on the old page and open on the new one. */
export default function Template({ children }: { children: ReactNode }) {
  return <ViewTransition enter="doors" exit="doors" default="none"><main id="main" tabIndex={-1} className="bg-bg outline-none">{children}</main></ViewTransition>;
}
