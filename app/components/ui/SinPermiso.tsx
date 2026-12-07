import { ButtonLink } from "./Button";

/**
 * Estado de acceso restringido.
 * Si el proyecto ya tiene este componente (tarea de Auditorías), usa ese y borra este.
 */
export function SinPermiso({ backHref: _backHref = "/menu_modulos" }: { backHref?: string }) {
  return (
    <section className="mx-auto max-w-lg rounded-lg border border-[#e4e2df] bg-white p-6 text-center shadow-sm">
      <h2 className="mb-2 text-lg font-bold text-[#111111]">Acceso restringido</h2>
      <p className="mb-5 text-sm text-[#2b2b2b]">No tiene permiso para ver esta sección.</p>
      <ButtonLink href="/menu_modulos">Regresar al menú</ButtonLink>
    </section>
  );
}
