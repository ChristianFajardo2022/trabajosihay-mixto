// app/auth/login/page.jsx
import { Suspense } from "react";
import LoginClient from "./LoginClient";
import { CardComun } from "@/components/ui/CardComun";

export const dynamic = "force-dynamic"; // evita SSG si fuera necesario

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <CardComun>
        <LoginClient />
      </CardComun>
    </Suspense>
  );
}
