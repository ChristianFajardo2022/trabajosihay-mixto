// app/api/delete-unverified-user/route.js
import { adminAuth } from '@/lib/firebase/adminApp';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { uid } = await request.json();

    if (!uid) {
      return NextResponse.json(
        { error: 'UID es requerido' },
        { status: 400 }
      );
    }

    // Eliminar el usuario de Firebase Authentication
    await adminAuth.deleteUser(uid);
    
    console.log(`✅ Usuario ${uid} eliminado de Authentication`);
    
    return NextResponse.json({
      success: true,
      message: 'Usuario eliminado correctamente',
    });
  } catch (error) {
    console.error('Error eliminando usuario:', error);
    
    // Si el usuario no existe, no es un error
    if (error.code === 'auth/user-not-found') {
      return NextResponse.json({
        success: true,
        message: 'Usuario no encontrado',
      });
    }
    
    return NextResponse.json(
      {
        error: 'Error al eliminar usuario',
        details: error.message,
      },
      { status: 500 }
    );
  }
}