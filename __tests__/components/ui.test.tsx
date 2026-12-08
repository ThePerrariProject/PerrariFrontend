import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "../../app/components/ui/ConfirmDialog";
import { Pagination } from "../../app/components/ui/Pagination";
import { PasswordRules } from "../../app/components/ui/PasswordRules";

// jsdom no trae las funciones de <dialog>: se simulan solo en esta prueba
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});

describe("Paginación", () => {
  it("no aparece con una sola página", () => {
    render(<Pagination page={1} totalPages={1} onChange={vi.fn()} />);
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("marca la página actual y permite cambiar", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Pagination page={5} totalPages={10} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Página 5" })).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("button", { name: "Página 2" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Anterior" }));
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Página 10" }));
    expect(onChange.mock.calls).toEqual([[4], [6], [10]]);
  });
});

describe("Reglas de contraseña", () => {
  it("dice con texto qué cumple y qué falta", () => {
    render(<PasswordRules id="reglas" password="abc" context={{}} />);
    expect(screen.getByText("Una letra minúscula")).toHaveTextContent("(cumple)");
    expect(screen.getByText("Un número")).toHaveTextContent("(pendiente)");
  });
});

describe("Ventana de confirmación", () => {
  const montar = (extra: { busy?: boolean; error?: string } = {}) => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(
      <ConfirmDialog open title="Desactivar usuario" confirmLabel="Desactivar" onConfirm={onConfirm} onClose={onClose} {...extra}>
        Perderá el acceso.
      </ConfirmDialog>,
    );
    return { onConfirm, onClose, dialogo: screen.getByRole("dialog") };
  };

  it("confirma y cancela", async () => {
    const user = userEvent.setup();
    const { onConfirm, onClose } = montar();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Desactivar" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("se cierra con Escape o al pulsar fuera", () => {
    const { onClose, dialogo } = montar();
    fireEvent(dialogo, new Event("cancel", { cancelable: true }));
    fireEvent.click(dialogo);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("mientras procesa no se puede cerrar", () => {
    const { onClose, dialogo } = montar({ busy: true, error: "Fallo simulado" });
    fireEvent(dialogo, new Event("cancel", { cancelable: true }));
    fireEvent.click(dialogo);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Procesando…" })).toBeDisabled();
    expect(screen.getByText("Fallo simulado")).toBeInTheDocument();
  });
});
