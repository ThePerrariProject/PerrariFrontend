import {
  AuthCard,
  Divider,
  FieldLabel,
  OtpBoxes,
  PrimaryLink,
  TextLink,
} from "../../../components/auth/ui";

// Pantalla: activar el 2FA (escanear QR y confirmar con el primer código).
export default function ActivarPage() {
  return (
    <AuthCard title="Activar verificación en dos pasos" wide>
      <ol className="mb-[18px] list-decimal pl-[18px] text-[13px] leading-relaxed text-[#6f6f6f]">
        <li>Abre Google Authenticator, Microsoft Authenticator o similar.</li>
        <li>Escanea el código QR.</li>
        <li>Ingresa el código de 6 dígitos que aparece en la app.</li>
      </ol>

      <div className="mb-3.5 flex justify-center border border-[#e4e2df] bg-white p-3">
        {/* Imagen de ejemplo; el backend entregará el QR real */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/qr-ejemplo.svg" alt="Código QR" width={160} height={160} />
      </div>

      <FieldLabel>¿No puedes escanear? Clave manual</FieldLabel>
      <div className="mb-5 flex h-[34px] items-center justify-between gap-2 rounded-[2px] border border-[#d9d9d9] bg-[#fafafa] px-2.5">
        <span className="font-mono text-xs tracking-[0.08em]">JBSW Y3DP EHPK 3PXP</span>
        <span className="text-xs text-[#922f2f]">Copiar</span>
      </div>

      <div className="mb-5">
        <FieldLabel>Código de verificación</FieldLabel>
        <OtpBoxes />
      </div>

      <PrimaryLink href="/perfil/seguridad/2fa/codigos">Activar</PrimaryLink>

      <Divider />
      <div className="flex justify-center">
        <TextLink href="/" muted>
          Cancelar
        </TextLink>
      </div>
    </AuthCard>
  );
}
