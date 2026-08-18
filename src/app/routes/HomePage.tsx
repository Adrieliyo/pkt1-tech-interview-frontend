import { useSession } from "../../hooks/useSession";

export function HomePage() {
  const { session } = useSession();

  const displayName = session?.fullName ?? session?.email ?? "";

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold tracking-tight">
        Hola, {displayName}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Bienvenido a ShipmentTracker.
      </p>
    </div>
  );
}
