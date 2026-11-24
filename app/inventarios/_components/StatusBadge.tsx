import { Badge } from "../../components/ui/Badge";
import { LockIcon } from "../../components/ui/Icons";
import { STATUS_LABELS } from "../_lib/dictionaries";
import type { DisplayStatus } from "../_lib/types";

const TONES = {
  AVAILABLE: "success",
  BLOCKED: "warning",
  MAINTENANCE: "info",
  SOLD: "neutral",
  DECOMMISSIONED: "danger",
} as const;

/** El estatus se distingue por el texto (y el candado en las bloqueadas), no solo por el color. */
export function StatusBadge({ status }: { status: DisplayStatus }) {
  return (
    <Badge tone={TONES[status]}>
      {status === "BLOCKED" && <LockIcon className="h-3 w-3" />}
      {STATUS_LABELS[status]}
    </Badge>
  );
}
