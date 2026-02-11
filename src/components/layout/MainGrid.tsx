import type { PropsWithChildren } from "react";

export function MainGrid({ children }: PropsWithChildren): JSX.Element {
  return <main className="main-grid">{children}</main>;
}
