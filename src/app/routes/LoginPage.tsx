import { Navigate } from "react-router-dom";
import { useSession } from "../../hooks/useSession";
import { LoginForm } from "../../components/auth/LoginForm";
import { Alert, AlertDescription } from "../../components/ui/alert";

export function LoginPage() {
  const { session, expiryReason } = useSession();

  if (session) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center gap-4 p-6">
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
  );
}
