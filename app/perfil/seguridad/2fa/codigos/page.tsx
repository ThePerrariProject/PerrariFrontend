import { AuthCard, Hint, PrimaryLink, TextLink } from "../../../../components/auth/ui";

const CODIGOS = [
  "K7M2-9QXA", "P4TZ-81WD", "N6RB-3HJC", "V9LE-5YUS",
  "D2FG-7MPQ", "X8CK-4ZTN", "B3WH-6RVA", "J5SY-2LDE",
];

// Pantalla: códigos de recuperación que se muestran una sola vez al activar el 2FA.
export default function CodigosPage() {
  return (
    <AuthCard title="Códigos de recuperación" wide>
      <Hint>
        La verificación en dos pasos quedó activada. Guarda estos códigos en un lugar seguro.
      </Hint>

      <div className="mb-4 grid grid-cols-2 gap-2">
        {CODIGOS.map((c) => (
          <div
            key={c}
            className="rounded-[2px] border border-[#d9d9d9] bg-[#fafafa] py-2 text-center font-mono text-[12.5px] tracking-[0.06em]"
          >
            {c}
          </div>
        ))}
      </div>

      <div className="mb-4 flex justify-center gap-4">
        <TextLink href="#">Copiar todos</TextLink>
        <TextLink href="#">Descargar .txt</TextLink>
      </div>

      <div className="mb-[18px] border-l-[3px] border-[#922f2f] bg-[#f8eded] px-2.5 py-2 text-xs leading-normal text-[#7a2525]">
        Solo se muestran esta vez. Cada código sirve una sola vez si pierdes acceso a tu teléfono.
      </div>

      <PrimaryLink href="/">Entendido</PrimaryLink>
    </AuthCard>
  );
}
