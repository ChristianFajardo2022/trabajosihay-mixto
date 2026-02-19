"use client";

import { useState, useEffect } from "react";
import { 
  getAllCandidatos, 
  getAllEmpleadores, 
  toggleUserBlock, 
  deleteUser 
} from "@/lib/firestore/super-admin";
import { debugUserDocuments } from "@/lib/firestore/debug-user";
import { Users, Shield, ShieldOff, Trash2, Mail, Phone, Calendar } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useRouter } from "next/navigation";

const SuperAdminPage = () => {
  const { profile } = useAuthStore();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("candidatos");
  const [candidatos, setCandidatos] = useState([]);
  const [empleadores, setEmpleadores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  // Verificar permisos
  useEffect(() => {
    if (profile && profile.role !== "super-admin") {
      router.replace("/dashboard");
    }
  }, [profile, router]);

  // Cargar datos
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [candidatosRes, empleadoresRes] = await Promise.all([
        getAllCandidatos(),
        getAllEmpleadores()
      ]);

      if (candidatosRes.ok) setCandidatos(candidatosRes.data);
      if (empleadoresRes.ok) setEmpleadores(empleadoresRes.data);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBlock = async (uid, userType, currentDisabled) => {
    setActionLoading(`block-${uid}`);
    try {
      const result = await toggleUserBlock(uid, !currentDisabled);
      if (result.ok) {
        // Actualizar estado local
        if (userType === 'candidato') {
          setCandidatos(prev => prev.map(user => 
            user.uid === uid ? { ...user, disabled: !currentDisabled } : user
          ));
        } else {
          setEmpleadores(prev => prev.map(user => 
            user.uid === uid ? { ...user, disabled: !currentDisabled } : user
          ));
        }
        alert(result.message);
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      alert(`Error: ${error.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteUser = async (uid, userType, userName) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar completamente a ${userName}? Esta acción no se puede deshacer.`)) {
      return;
    }

    setActionLoading(`delete-${uid}`);
    try {
      // Primero hacer debug para ver qué documentos existen
      console.log("=== DEBUGGING BEFORE DELETE ===");
      await debugUserDocuments(uid);
      
      const result = await deleteUser(uid, userType);
      if (result.ok) {
        // Remover del estado local
        if (userType === 'candidato') {
          setCandidatos(prev => prev.filter(user => user.uid !== uid));
        } else {
          setEmpleadores(prev => prev.filter(user => user.uid !== uid));
        }
        alert(result.message);
      } else {
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      alert(`Error: ${error.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "No disponible";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('es-ES');
  };

  const UserCard = ({ user, userType }) => (
    <div className={`bg-white rounded-lg shadow-md p-6 border-l-4 ${
      user.disabled ? 'border-red-500 bg-red-50' : 'border-blue-500'
    }`}>
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="font-semibold text-lg text-gray-800">
            {user.publicProfile?.fullName || user.email}
          </h3>
          <p className="text-gray-600 text-sm">
            {user.publicProfile?.headline || "Sin descripción"}
          </p>
          {user.disabled && (
            <span className="inline-block bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full mt-2">
              BLOQUEADO
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2 text-sm text-gray-600 mb-4">
        <div className="flex items-center gap-2">
          <Mail size={16} />
          <span>{user.email}</span>
        </div>
        {user.publicProfile?.phone && (
          <div className="flex items-center gap-2">
            <Phone size={16} />
            <span>{user.publicProfile.phone}</span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Calendar size={16} />
          <span>Registrado: {formatDate(user.createdAt)}</span>
        </div>
        <div className="flex items-center gap-2">
          <Users size={16} />
          <span>UID: {user.uid}</span>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => handleToggleBlock(user.uid, userType, user.disabled)}
          disabled={actionLoading === `block-${user.uid}`}
          className={`flex items-center gap-2 px-3 py-2 rounded text-sm font-medium transition-colors ${
            user.disabled
              ? 'bg-green-100 hover:bg-green-200 text-green-800'
              : 'bg-yellow-100 hover:bg-yellow-200 text-yellow-800'
          } ${actionLoading === `block-${user.uid}` ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {user.disabled ? <Shield size={16} /> : <ShieldOff size={16} />}
          {actionLoading === `block-${user.uid}` ? 'Procesando...' : 
           user.disabled ? 'Desbloquear' : 'Bloquear'}
        </button>

        <button
          onClick={() => handleDeleteUser(user.uid, userType, user.publicProfile?.fullName || user.email)}
          disabled={actionLoading === `delete-${user.uid}`}
          className={`flex items-center gap-2 px-3 py-2 rounded text-sm font-medium bg-red-100 hover:bg-red-200 text-red-800 transition-colors ${
            actionLoading === `delete-${user.uid}` ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          <Trash2 size={16} />
          {actionLoading === `delete-${user.uid}` ? 'Eliminando...' : 'Eliminar'}
        </button>
      </div>
    </div>
  );

  if (profile?.role !== "super-admin") {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Acceso Denegado</h2>
          <p className="text-gray-600">No tienes permisos para acceder a esta página.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Panel de Super Administrador</h1>
        <p className="text-gray-600">Gestiona todos los usuarios del sistema</p>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab("candidatos")}
          className={`px-4 py-2 rounded-md font-medium transition-colors ${
            activeTab === "candidatos"
              ? "bg-white text-blue-600 shadow-sm"
              : "text-gray-600 hover:text-gray-800"
          }`}
        >
          Candidatos ({candidatos.length})
        </button>
        <button
          onClick={() => setActiveTab("empleadores")}
          className={`px-4 py-2 rounded-md font-medium transition-colors ${
            activeTab === "empleadores"
              ? "bg-white text-blue-600 shadow-sm"
              : "text-gray-600 hover:text-gray-800"
          }`}
        >
          Empleadores ({empleadores.length})
        </button>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        /* Content */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeTab === "candidatos" &&
            candidatos.map((candidato) => (
              <UserCard key={candidato.uid} user={candidato} userType="candidato" />
            ))}

          {activeTab === "empleadores" &&
            empleadores.map((empleador) => (
              <UserCard key={empleador.uid} user={empleador} userType="empleador" />
            ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && 
        ((activeTab === "candidatos" && candidatos.length === 0) ||
         (activeTab === "empleadores" && empleadores.length === 0)) && (
        <div className="text-center py-12">
          <Users size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-800 mb-2">
            No hay {activeTab} registrados
          </h3>
          <p className="text-gray-600">
            Cuando se registren {activeTab}, aparecerán aquí.
          </p>
        </div>
      )}

      {/* Refresh button */}
      <div className="fixed bottom-6 right-6">
        <button
          onClick={loadData}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full shadow-lg transition-colors disabled:opacity-50"
          title="Actualizar datos"
        >
          <Users size={20} />
        </button>
      </div>
    </div>
  );
};

export default SuperAdminPage;
