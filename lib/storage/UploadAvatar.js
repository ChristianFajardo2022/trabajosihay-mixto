"use client";

import { storage } from "@/lib/firebase/clientApp";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { SquarePen } from "lucide-react";
import { useRef, useState } from "react";

export function AvatarUploader({ uid, onUploaded, Avatar, size }) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const triggerPicker = () => fileInputRef.current?.click();

  const onFile = async (file) => {
    try {
      if (!file || !uid) return;

      if (!file.type.startsWith("image/")) {
        alert("Solo se permiten imágenes.");
        return;
      }

      // Extensión permitida por tus reglas (jpg|jpeg|png|webp)
      const mimeToExt = {
        "image/jpeg": "jpg",
        "image/jpg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
      };
      let ext = mimeToExt[file.type];
      if (!ext) {
        const name = (file.name || "").toLowerCase();
        if (name.endsWith(".jpeg") || name.endsWith(".jpg")) ext = "jpg";
        else if (name.endsWith(".png")) ext = "png";
        else if (name.endsWith(".webp")) ext = "webp";
      }
      if (!ext) {
        alert("Formato no permitido. Usa JPG, PNG o WEBP.");
        return;
      }

      // Tus reglas: public/avatars/{fileName} con fileName === `${uid}.${ext}`
      const path = `public/avatars/${uid}.${ext}`;

      setUploading(true);

      const storageRef = ref(storage, path);

      await uploadBytes(storageRef, file, {
        contentType: file.type || `image/${ext}`,
      });

      const url = await getDownloadURL(storageRef);
      await onUploaded(url); // guarda en users + candidatos_publico + Auth
    } catch (e) {
      console.error(e);
      alert("Error al subir la imagen.");
    } finally {
      setUploading(false);
      // limpia el input para permitir volver a seleccionar el mismo archivo si se quiere
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex items-start gap-3">
      {/* Preview */}
      <div
        className={`relative ${
          size ? size : "h-28 w-28"
        } rounded-full overflow-hidden bg-background/60 border border-foreground/10 shrink-0`}
      >
        {Avatar}
        {/* Botón con el ícono que dispara el file picker */}
        <button
          type="button"
          onClick={triggerPicker}
          className="absolute bottom-0 w-full flex justify-center items-center md:p-1 rounded-md bg-background/70 border border-foreground/20 hover:border-t-foreground/40"
          title={uploading ? "Subiendo..." : "Cambiar foto"}
          disabled={uploading}
        >
          <SquarePen className="size-4 text-ancla" />
        </button>
      </div>

      {/* Controles */}
      <div className="flex-1">
        {/* Input de archivo oculto que usa el ícono para abrirse */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </div>
    </div>
  );
}
