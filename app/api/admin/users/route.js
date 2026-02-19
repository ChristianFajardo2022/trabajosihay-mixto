import { NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase/adminApp";

export async function DELETE(request) {
  try {
    const { uid } = await request.json();

    if (!uid) {
      return NextResponse.json(
        { ok: false, error: "UID es requerido" },
        { status: 400 }
      );
    }

    // Eliminar usuario de Firebase Authentication
    await adminAuth.deleteUser(uid);

    return NextResponse.json({ 
      ok: true, 
      message: "Usuario eliminado de Authentication" 
    });

  } catch (error) {
    console.error("Error deleting user from auth:", error);
    
    // Si el usuario ya no existe en Auth, considerarlo como éxito
    if (error.code === 'auth/user-not-found') {
      return NextResponse.json({ 
        ok: true, 
        message: "Usuario ya no existe en Authentication" 
      });
    }

    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const { uid, disabled } = await request.json();

    if (!uid || typeof disabled !== 'boolean') {
      return NextResponse.json(
        { ok: false, error: "UID y disabled son requeridos" },
        { status: 400 }
      );
    }

    // Actualizar el estado del usuario en Firebase Authentication
    await adminAuth.updateUser(uid, { disabled });

    return NextResponse.json({ 
      ok: true, 
      message: disabled ? "Usuario bloqueado en Authentication" : "Usuario desbloqueado en Authentication"
    });

  } catch (error) {
    console.error("Error updating user in auth:", error);
    
    // Si el usuario no existe en Auth, continuar
    if (error.code === 'auth/user-not-found') {
      return NextResponse.json({ 
        ok: true, 
        message: "Usuario no encontrado en Authentication, pero continuando..." 
      });
    }

    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }
}