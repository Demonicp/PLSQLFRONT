import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  CalendarCheck2,
  CalendarDays,
  CalendarX2,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  Package,
  Pill,
  ScrollText,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Users,
} from "lucide-react";
import type { RolPreview } from "@/lib/domain/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: RolPreview[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

const ALL_ROLES: RolPreview[] = [
  "ADMIN",
  "MEDICO",
  "RECEPCION",
  "FARMACEUTICO",
  "AUDITOR",
  "PACIENTE",
];

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "General",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard, roles: ALL_ROLES },
      {
        href: "/agendas",
        label: "Agenda médica",
        icon: CalendarDays,
        roles: ["ADMIN", "MEDICO", "RECEPCION"],
      },
      {
        href: "/citas",
        label: "Citas",
        icon: CalendarCheck2,
        roles: ["ADMIN", "MEDICO", "RECEPCION", "PACIENTE", "AUDITOR"],
      },
    ],
  },
  {
    label: "Atención",
    items: [
      {
        href: "/consultas",
        label: "Consultas",
        icon: ClipboardCheck,
        roles: ["ADMIN", "MEDICO"],
      },
      {
        href: "/consultas/nueva",
        label: "Registrar consulta",
        icon: Stethoscope,
        roles: ["ADMIN", "MEDICO"],
      },
      {
        href: "/historias",
        label: "Historias clínicas",
        icon: ClipboardList,
        roles: ["ADMIN", "MEDICO", "PACIENTE", "AUDITOR"],
      },
      {
        href: "/recetas",
        label: "Recetas",
        icon: Pill,
        roles: ["ADMIN", "MEDICO", "FARMACEUTICO", "PACIENTE"],
      },
    ],
  },
  {
    label: "Operación",
    items: [
      {
        href: "/farmacia",
        label: "Farmacia",
        icon: Package,
        roles: ["ADMIN", "FARMACEUTICO"],
      },
      {
        href: "/pacientes",
        label: "Pacientes",
        icon: Users,
        roles: ["ADMIN", "RECEPCION", "MEDICO"],
      },
      {
        href: "/medicos",
        label: "Médicos",
        icon: UserRound,
        roles: ["ADMIN", "RECEPCION"],
      },
      {
        href: "/citas/cancelacion-masiva",
        label: "Cancelación masiva",
        icon: CalendarX2,
        roles: ["ADMIN", "RECEPCION"],
      },
    ],
  },
  {
    label: "Análisis",
    items: [
      {
        href: "/reportes",
        label: "Reportes",
        icon: BarChart3,
        roles: ["ADMIN", "MEDICO", "AUDITOR"],
      },
      {
        href: "/auditoria",
        label: "Auditoría",
        icon: ScrollText,
        roles: ["ADMIN", "AUDITOR"],
      },
      {
        href: "/seguridad",
        label: "Seguridad",
        icon: ShieldCheck,
        roles: ["ADMIN", "AUDITOR"],
      },
    ],
  },
];

export const PAGE_TITLES: Record<string, string> = {
  "/": "Resumen general",
  "/agendas": "Agenda médica",
  "/citas": "Gestión de citas",
  "/citas/nueva": "Agendar cita",
  "/citas/cancelacion-masiva": "Cancelación masiva",
  "/consultas": "Consultas",
  "/consultas/nueva": "Registrar consulta",
  "/historias": "Historias clínicas",
  "/recetas": "Recetas médicas",
  "/recetas/nueva": "Nueva receta",
  "/farmacia": "Farmacia e inventario",
  "/reportes": "Reportes",
  "/auditoria": "Auditoría",
  "/seguridad": "Seguridad y roles",
  "/pacientes": "Pacientes",
  "/medicos": "Médicos",
};

export function visibleGroups(role: RolPreview): NavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.roles.includes(role)),
  })).filter((group) => group.items.length > 0);
}

export function pageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (pathname.startsWith("/historias/")) return "Detalle de historia";
  if (pathname.startsWith("/recetas/")) return "Detalle de receta";
  return "MediCitas";
}
