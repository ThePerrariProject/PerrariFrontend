import { ButtonLink } from "./Button";
import { Card } from "./PageHeader";

/**
 * Estado de acceso restringido.
 * Si el proyecto ya tiene este componente (tarea de Auditorías), usa ese y borra este.
 */
export function SinPermiso({ backHref = "/" }: { backHref?: string }) {
  return (
    <Card className="mx-auto max-w-lg text-center">
      <h2 className="mb-2 text-lg font-bold text-[var(--ui-text,#111)]">Acceso restringido</h2>
      <p className="mb-5 text-sm text-[var(--ui-text-2,#2b2b2b)]">No tiene permiso para ver esta sección.</p>
      <ButtonLink href={backHref}>Regresar</ButtonLink>
    </Card>
  );
}
