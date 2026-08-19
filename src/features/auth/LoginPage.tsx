import { Navigate } from "react-router-dom";
import { Package, ShieldCheck, Truck } from "lucide-react";
import { useSession } from "../../hooks/useSession";
import { LoginForm } from "./LoginForm";
import { Alert, AlertDescription } from "../../components/ui/alert";

export function LoginPage() {
  const { session, expiryReason } = useSession();

  if (session) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-900 p-10 text-white lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.08),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(255,255,255,0.06),transparent_40%)]"
        />

        <div className="relative flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-white/10">
            <Package className="size-5" />
          </div>
          <span className="text-lg font-semibold tracking-tight">
            Shipment Tracker
          </span>
        </div>

        <div className="relative space-y-6">
          <h1 className="max-w-md text-3xl font-semibold tracking-tight text-balance">
            Gestiona tus envíos de punta a punta.
          </h1>
          <p className="max-w-sm text-sm text-slate-300">
            Consulta, filtra y da seguimiento al estado de cada envío desde un
            solo lugar, con el historial completo de eventos siempre a la mano.
          </p>

          <div className="flex flex-col gap-4 pt-4">
            <div className="flex items-center gap-3 text-sm text-slate-300">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                <Truck className="size-4" />
              </div>
              Seguimiento en tiempo real del estado de cada envío
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-300">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                <ShieldCheck className="size-4" />
              </div>
              Acceso controlado según el rol de cada usuario
            </div>
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          © {new Date().getFullYear()} ShipmentTracker
        </p>
      </div>

      <div className="flex flex-col items-center justify-center gap-4 bg-slate-50 p-6">
        <div className="mb-2 flex items-center gap-2 lg:hidden">
          <div className="flex size-9 items-center justify-center rounded-xl bg-slate-900 text-white">
            <Package className="size-5" />
          </div>
          <span className="text-lg font-semibold tracking-tight text-slate-900">
            ShipmentTracker
          </span>
        </div>

        <div className="flex w-full max-w-sm flex-col gap-4">
          {expiryReason === "expired" ? (
            <Alert variant="destructive">
              <AlertDescription>
                Tu sesión expiró, inicia sesión de nuevo.
              </AlertDescription>
            </Alert>
          ) : null}

          <LoginForm />
        </div>
      </div>
    </div>
  );
}
