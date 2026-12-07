"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  enableTwoFactor,
  getAuthError,
  getQrImageSource,
  getRecoveryCodes,
  setupTwoFactor,
} from "../../../routes";
import { AuthCard, Divider, FieldLabel, OtpBoxes, TextLink } from "../../../components/auth/ui";

export default function ActivarPage() {
  const router = useRouter();
  const loadStarted = useRef(false);
  const [qrSource, setQrSource] = useState<string | null>(null);
  const [manualKey, setManualKey] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (loadStarted.current) return;
    loadStarted.current = true;

    async function loadSetup() {
      try {
        const response = await setupTwoFactor();
        const imageSource =
          getQrImageSource(response) ??
          (response.otpAuthUri
            ? await QRCode.toDataURL(response.otpAuthUri, { width: 320, margin: 1 })
            : null);

        if (!imageSource) {
          setError("El servidor no devolvió un código QR válido.");
          return;
        }

        setQrSource(imageSource);
        setManualKey(response.manualKey ?? response.secret ?? "");
      } catch (requestError) {
        setError(getAuthError(requestError));
      }
    }

    loadSetup();
  }, []);

  async function handleEnable() {
    if (code.length !== 6) {
      setError("Ingresa los 6 dígitos del código.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const response = await enableTwoFactor(code);
      sessionStorage.setItem("recoveryCodes", JSON.stringify(getRecoveryCodes(response)));
      router.replace("/perfil/seguridad/2fa/codigos");
    } catch (requestError) {
      setError(getAuthError(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard title="Activar verificación en dos pasos" wide>
      <ol className="mb-[18px] list-decimal pl-[18px] text-[13px] leading-relaxed text-[#6f6f6f]">
        <li>Abre Google Authenticator, Microsoft Authenticator o similar.</li>
        <li>Escanea el código QR.</li>
        <li>Ingresa el código de 6 dígitos que aparece en la app.</li>
      </ol>

      <div className="mb-3.5 flex min-h-48 items-center justify-center border border-[#e4e2df] bg-white p-3">
        {qrSource ? (
          <Image src={qrSource} alt="Código QR para activar 2FA" width={160} height={160} unoptimized />
        ) : (
          <span className="text-xs text-[#6f6f6f]">{error || "Generando código QR..."}</span>
        )}
      </div>

      <FieldLabel>¿No puedes escanear? Clave manual</FieldLabel>
      <div className="mb-5 flex h-[34px] items-center justify-between gap-2 rounded-[2px] border border-[#d9d9d9] bg-[#fafafa] px-2.5">
        <span className="font-mono text-xs tracking-[0.08em]">{manualKey || "—"}</span>
      </div>

      <div className="mb-5">
        <FieldLabel>Código de verificación</FieldLabel>
        <OtpBoxes value={code} onChange={setCode} disabled={isSubmitting} />
      </div>

      <button
        type="button"
        onClick={handleEnable}
        disabled={isSubmitting}
        className="mb-3.5 flex h-[34px] w-full items-center justify-center rounded-[2px] bg-[#922f2f] text-[11px] font-bold uppercase tracking-[0.06em] text-white hover:bg-[#7a2525] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Activando..." : "Activar"}
      </button>
      {error && <p className="mb-3.5 text-xs text-red-700">{error}</p>}

      <Divider />
      <div className="flex justify-center">
        <TextLink href="/" muted>
          Cancelar
        </TextLink>
      </div>
    </AuthCard>
  );
}
