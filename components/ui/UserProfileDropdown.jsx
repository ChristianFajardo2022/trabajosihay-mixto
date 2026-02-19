// components/ui/UserProfileDropdown.jsx
"use client";

import { useState, useEffect, useRef, use } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  User,
  Settings,
  LogOut,
  ClipboardList,
  IdCard,
  Briefcase,
  SquarePen,
} from "lucide-react";

import { Avatar } from "./Avatar";
import { getDisplayName } from "@/lib/utils/helpers/helpers";
import { candidateLinks, employerLinks } from "@/lib/utils/Links/Links";

// ---------- Componente ----------
export default function UserProfileDropdown({
  user,
  profile,
  role,
  handleLogout,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!user) return null;

  const displayName = getDisplayName(profile, user);

  const RoleAnchors = () => {
    const links =
      profile?.role === "empleador" || profile?.role === "empelador"
        ? employerLinks
        : candidateLinks;

    return (
      <nav className="flex flex-col gap-1 mt-2">
        {links.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center px-3 py-2 text-sm rounded-md hover:bg-foregroundLigth/10"
            title={label}
            aria-label={label}
            onClick={() => setIsOpen(false)}
          >
            <Icon className="w-4 h-4 mr-3 text-foregroundLigth/40" />
            {label}
          </Link>
        ))}
      </nav>
    );
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Botón avatar */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="overflow-hidden cursor-pointer flex items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-backgroundLigth focus:ring-foregroundLigth/40"
        aria-label="Abrir menú de usuario"
      >
        <div className="w-8 h-8 rounded-full object-cover">
          <Avatar profile={profile?.photoURL} user={user} />
        </div>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute -right-18 md:right-0 mt-2 w-58 lg:w-72 origin-top-right rounded-md bg-backgroundLigth text-foregroundLigth shadow-lg ring-1 ring-foregroundLigth/20 ring-opacity-5 focus:outline-none z-50">
          <div className="py-2 px-3">
            <div className="mb-2">
              <p className="font-bold text-sm">{displayName}</p>
              <p className="text-xs text-foregroundLigth/40">
                {profile?.email || user?.email}
              </p>
            </div>

            <hr className="border-foregroundLigth/10" />

            <div className="py-2">
              <RoleAnchors />
            </div>

            <hr className="border-foregroundLigth/10" />

            <div className="py-2">
              <button
                onClick={() => {
                  handleLogout();
                  setIsOpen(false);
                }}
                className="cursor-pointer w-full flex items-center px-3 py-2 text-sm rounded-md text-cancelado/90 hover:bg-cancelado hover:text-foreground"
              >
                <LogOut className="w-4 h-4 mr-3" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
