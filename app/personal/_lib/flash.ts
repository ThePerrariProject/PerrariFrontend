// Mensaje que se muestra una sola vez en la pantalla siguiente (por ejemplo, tras crear un usuario).
// Vive en memoria: no se guarda en el navegador.

let pending: string | null = null;

export function setFlash(message: string) {
  pending = message;
}

export function takeFlash(): string | null {
  const message = pending;
  pending = null;
  return message;
}
