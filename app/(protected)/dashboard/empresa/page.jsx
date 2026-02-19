"use client";
import EmployerProfileEditor from "@/components/profile/EmployerProfileEditor";

export default function EmpresaDashboardPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Perfil de empresa</h1>
      <EmployerProfileEditor />
    </div>
  );
}
