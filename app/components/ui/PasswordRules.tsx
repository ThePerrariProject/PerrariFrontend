import { evaluatePassword, type PasswordContext } from "../../personal/_lib/password-rules";
import { CheckIcon, CircleIcon } from "./Icons";

/** Lista de reglas que se va marcando mientras se escribe. Cada regla indica su estado con texto, no solo con color. */
export function PasswordRules({ id, password, context }: { id: string; password: string; context: PasswordContext }) {
  const rules = evaluatePassword(password, context);
  return (
    <div id={id} className="rounded-md bg-[#f5f3f0] px-3 py-2.5">
      <p className="mb-1.5 text-xs font-semibold text-[#2b2b2b]">La contraseña debe cumplir:</p>
      <ul className="space-y-1">
        {rules.map((rule) => (
          <li
            key={rule.id}
            className={`flex items-start gap-2 text-xs ${rule.ok ? "text-[#1b5a34]" : "text-[#4a4a4a]"}`}
          >
            {rule.ok ? (
              <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <CircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            <span>
              {rule.label}
              <span className="sr-only">{rule.ok ? " (cumple)" : " (pendiente)"}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
