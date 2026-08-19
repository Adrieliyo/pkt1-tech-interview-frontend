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
import type { ModuleId, Role, SidebarModule } from "../../types/auth";
import { ROLE_LABEL, SIDEBAR_MODULES, SIDEBAR_MODULES_BY_ROLE } from "../../types/auth";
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

// Domain grouping is only meaningful for the two roles with the broadest module access
// (SuperAdmin sees everything; BranchManager is the primary operator of most modules) — every
// other role only ever has a couple of modules (see SIDEBAR_MODULES_BY_ROLE), so splitting their
// sidebar into "Operaciones"/"Comercial" would just be visual noise over 1-2 links.
const DOMAIN_GROUPED_ROLES: Role[] = ["SuperAdmin", "BranchManager"];

const OPERATIONS_MODULE_IDS: ModuleId[] = [
  "shipments",
  "branches",
  "employees",
  "vehicles",
];
const COMMERCIAL_MODULE_IDS: ModuleId[] = ["customers", "orders"];

function renderModuleItem(module: SidebarModule, currentPath: string) {
  const Icon = SIDEBAR_MODULE_ICON[module.id];

  return (
    <SidebarMenuItem key={module.id}>
      {module.href ? (
        <SidebarMenuButton
          render={<Link to={module.href} />}
          isActive={currentPath === module.href}
          tooltip={module.label}
        >
          <Icon />
          <span>{module.label}</span>
        </SidebarMenuButton>
      ) : (
        <SidebarMenuButton disabled tooltip={`${module.label} — Próximamente`}>
          <Icon />
          <span>{module.label}</span>
        </SidebarMenuButton>
      )}
    </SidebarMenuItem>
  );
}

function ModuleGroup({
  label,
  modules,
  currentPath,
}: {
  label: string;
  modules: SidebarModule[];
  currentPath: string;
}) {
  if (modules.length === 0) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {modules.map((module) => renderModuleItem(module, currentPath))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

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
  const allowedModules = SIDEBAR_MODULES.filter((module) =>
    allowedModuleIds.has(module.id),
  );

  const useDomainGroups = DOMAIN_GROUPED_ROLES.includes(session.role);
  const operationsModules = allowedModules.filter((module) =>
    OPERATIONS_MODULE_IDS.includes(module.id),
  );
  const commercialModules = allowedModules.filter((module) =>
    COMMERCIAL_MODULE_IDS.includes(module.id),
  );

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
        {useDomainGroups ? (
          <>
            <ModuleGroup
              label="Operaciones"
              modules={operationsModules}
              currentPath={location.pathname}
            />
            <ModuleGroup
              label="Comercial"
              modules={commercialModules}
              currentPath={location.pathname}
            />
          </>
        ) : (
          <ModuleGroup
            label="Módulos"
            modules={allowedModules}
            currentPath={location.pathname}
          />
        )}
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
              {ROLE_LABEL[session.role]}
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
