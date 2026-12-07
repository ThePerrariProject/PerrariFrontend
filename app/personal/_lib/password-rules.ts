// Reglas de contraseña. Son una ayuda de usabilidad: la validación real la hace el backend.

export interface PasswordContext {
  email?: string;
  username?: string;
}

export interface PasswordRule {
  id: string;
  label: string;
  test: (password: string, ctx: PasswordContext) => boolean;
}

const same = (a: string, b?: string) => !!b && a.toLowerCase() === b.trim().toLowerCase();

export const PASSWORD_RULES: PasswordRule[] = [
  { id: "length", label: "De 12 a 128 caracteres", test: (p) => p.length >= 12 && p.length <= 128 },
  { id: "upper", label: "Una letra mayúscula", test: (p) => /\p{Lu}/u.test(p) },
  { id: "lower", label: "Una letra minúscula", test: (p) => /\p{Ll}/u.test(p) },
  { id: "number", label: "Un número", test: (p) => /\d/.test(p) },
  { id: "symbol", label: "Un símbolo (por ejemplo ! # $ %)", test: (p) => /[^\p{L}\d\s]/u.test(p) },
  {
    id: "identity",
    label: "Que no sea igual al correo ni al nombre de usuario",
    test: (p, ctx) => p.length > 0 && !same(p, ctx.email) && !same(p, ctx.username),
  },
];

export function evaluatePassword(password: string, ctx: PasswordContext) {
  return PASSWORD_RULES.map((rule) => ({ id: rule.id, label: rule.label, ok: rule.test(password, ctx) }));
}

export function passwordIsValid(password: string, ctx: PasswordContext): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(password, ctx));
}
