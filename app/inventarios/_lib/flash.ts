// Mensaje que se muestra una sola vez en la pantalla siguiente (por ejemplo, tras registrar un vehículo).
// Vive en memoria: no se guarda en el navegador.

let pending: string | null = null;

export function setFlash(message: string) {
  pending = message;
}

/** Lee el mensaje sin borrarlo (seguro de llamar en el render). */
export function peekFlash(): string | null {
  return pending;
}

export function clearFlash() {
  pending = null;
}
