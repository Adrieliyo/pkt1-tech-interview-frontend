import { Outlet } from "react-router-dom";

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="grow">
        <Outlet />
      </main>
    </div>
  );
}
