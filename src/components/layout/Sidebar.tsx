import { useState } from "react";
import {
  Building2,
  ClipboardList,
  LogOut,
  Package,
  Truck,
  UserCog,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useSession } from "../../hooks/useSession";
import type { ModuleId } from "../../types/auth";
import { SIDEBAR_MODULES, SIDEBAR_MODULES_BY_ROLE } from "../../types/auth";
import {
  Sidebar as SidebarPrimitive,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "../ui/sidebar";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Button } from "../ui/button";

const SIDEBAR_MODULE_ICON: Record<ModuleId, LucideIcon> = {
  shipments: Package,
  branches: Building2,
  customers: Users,
  employees: UserCog,
  orders: ClipboardList,
  vehicles: Truck,
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function AppSidebar() {
  const { session, logout } = useSession();
  const location = useLocation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  if (!session) return null;

  const allowedModuleIds = new Set(SIDEBAR_MODULES_BY_ROLE[session.role]);
  const displayName = session.fullName ?? session.email;

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <SidebarPrimitive collapsible="icon">
      <SidebarHeader>
        <div className="px-2 py-1.5 group-data-[collapsible=icon]:hidden">
          <p className="text-lg font-semibold text-sidebar-foreground">
            Shipment Tracker v1
          </p>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Módulos</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {SIDEBAR_MODULES.filter((module) =>
                allowedModuleIds.has(module.id),
              ).map((module) => {
                const Icon = SIDEBAR_MODULE_ICON[module.id];

                return module.href ? (
                  <SidebarMenuItem key={module.id}>
                    <SidebarMenuButton
                      render={<Link to={module.href} />}
                      isActive={location.pathname === module.href}
                      tooltip={module.label}
                    >
                      <Icon />
                      <span>{module.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ) : (
                  <SidebarMenuItem key={module.id}>
                    <SidebarMenuButton
                      disabled
                      tooltip={`${module.label} — Próximamente`}
                    >
                      <Icon />
                      <span>{module.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <div className="flex items-center gap-2">
          <Avatar>
            <AvatarFallback>{getInitials(displayName)}</AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-medium text-sidebar-foreground">
              {displayName}
            </p>
            <p className="truncate text-xs text-sidebar-foreground/70">
              {session.role}
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cerrar sesión"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="group-data-[collapsible=icon]:hidden"
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      </SidebarFooter>
    </SidebarPrimitive>
  );
}
