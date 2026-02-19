import {
  Briefcase,
  ClipboardList,
  IdCard,
  LayoutDashboard,
  Settings,
  SquarePen,
} from "lucide-react";

// Mis anclas para CANDIDATO
export const candidateLinks = [
  { href: "/dashboard/persona", label: "Mi CV", Icon: IdCard },
  {
    href: "/dashboard/persona/postulaciones",
    label: "Mis postulaciones",
    Icon: ClipboardList,
  },
  {
    href: "/dashboard/persona/configuracion",
    label: "Configuración",
    Icon: Settings,
  },
];

// Mis anclas para EMPLEADOR
export const employerLinks = [
  { href: "/dashboard/empresa", label: "Panel", Icon: LayoutDashboard },
  {
    href: "/dashboard/empresa/empleos",
    label: "Mis ofertas",
    Icon: Briefcase,
  },
  {
    href: "/dashboard/empresa/empleos/nuevo",
    label: "Publicar",
    Icon: SquarePen,
  },
];
