import type { ReactNode } from "react";
import { Notice } from "./status";

export function DataQualityBanner({
  title = "Data needs review",
  children,
  action,
}: {
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return <Notice tone="attention" title={title} action={action}>{children}</Notice>;
}
