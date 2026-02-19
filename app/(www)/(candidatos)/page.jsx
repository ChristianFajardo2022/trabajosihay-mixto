"use client";
import CandidateProfileEditor from "@/components/profile/CandidateProfileEditor";

export default function PersonaDashboardPage() {
  return (
    <div className="p-4 md:p-6">
      <h1 className="text-2xl font-bold mb-4">Perfil de candidato</h1>
      <CandidateProfileEditor />
    </div>
  );
}
