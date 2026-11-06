import {
  AuthCard,
  Divider,
  FieldLabel,
  Hint,
  PrimaryLink,
  TextInput,
  TextLink,
} from "../../../components/auth/ui";

// Pantalla: ingresar un código de recuperación (si no tiene su teléfono).
export default function RecuperacionPage() {
  return (
    <AuthCard title="Código de recuperación">
      <Hint>
        Ingresa uno de los códigos de emergencia que guardaste al activar el 2FA. Cada código solo
        se puede usar una vez.
      </Hint>

      <div className="mb-5">
        <FieldLabel>Código</FieldLabel>
        <TextInput placeholder="XXXX-XXXX" />
      </div>

      <PrimaryLink href="/">Ingresar</PrimaryLink>

      <Divider />
      <div className="flex flex-col items-center gap-2">
        <TextLink href="/login/2fa">Usar mi aplicación de autenticación</TextLink>
        <TextLink href="/login" muted>
          Volver al login
        </TextLink>
      </div>
    </AuthCard>
  );
}
