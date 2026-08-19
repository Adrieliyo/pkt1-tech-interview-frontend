import { useState } from "react";
import { X } from "lucide-react";
import type { EmployeeDto } from "../../types/employee";
import { createUserForEmployee } from "../../services/userService";
import { ApiError } from "../../services/apiClient";
import { RequiredMark } from "../../components/RequiredMark";

type CreateAccountModalProps = {
  isOpen: boolean;
  employee: EmployeeDto | null;
  onClose: () => void;
  onCreated: (employee: EmployeeDto) => void;
};

// Mirrors CreateUserDtoValidator.cs: required, min 8 chars, at least one digit, at least one
// uppercase letter — client-side check only for immediate feedback; the server remains the
// source of truth (same pattern as validateWeeklySchedule in the Branches module).
function validatePassword(password: string): string | null {
  if (!password) return "La contraseña es obligatoria.";
  if (password.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
  if (!/\d/.test(password)) return "La contraseña debe incluir al menos un número.";
  if (!/[A-Z]/.test(password)) {
    return "La contraseña debe incluir al menos una letra mayúscula.";
  }
  return null;
}

export function CreateAccountModal({
  isOpen,
  employee,
  onClose,
  onCreated,
}: CreateAccountModalProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !employee) return null;

  const resetAndClose = () => {
    setPassword("");
    setConfirmPassword("");
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    try {
      setIsSaving(true);
      setError(null);
      await createUserForEmployee({ employeeId: employee.id, password });
      onCreated(employee);
      resetAndClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Error desconocido al crear la cuenta.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Crear cuenta
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {employee.firstName} {employee.lastName} — {employee.email}
            </p>
          </div>

          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Cerrar"
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Contraseña
              <RequiredMark />
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres, 1 número, 1 mayúscula"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Confirmar contraseña
              <RequiredMark />
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
            />
          </div>

          {error ? (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSaving}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? "Creando..." : "Crear cuenta"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
