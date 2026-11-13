import {
  AuthCard,
  Divider,
  FieldLabel,
  Hint,
  OtpBoxes,
  PrimaryLink,
  TextLink,
} from "../../components/auth/ui";

// Pantalla: verificación del segundo factor (código de la app de autenticación).
export default function VerificacionPage() {
  return (
    <AuthCard title="Verificación">
      <Hint>Ingresa el código de 6 dígitos que muestra tu aplicación de autenticación.</Hint>

      <div className="mb-5">
        <FieldLabel>Código de verificación</FieldLabel>
        <OtpBoxes />
      </div>

      <PrimaryLink href="/">Verificar</PrimaryLink>

      <Divider />
      <div className="flex flex-col items-center gap-2">
        <TextLink href="/login/2fa/recuperacion">
          ¿No tienes tu teléfono? Usa un código de recuperación
        </TextLink>
        <TextLink href="/login" muted>
          Volver al login
        </TextLink>
      </div>
    </AuthCard>
  );
}
