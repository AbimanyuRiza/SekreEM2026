import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { isAuthenticated, isSekumUser } from "@/lib/auth";

interface RouteGuardProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: RouteGuardProps) {
  const location = useLocation();
  if (!isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return <>{children}</>;
}

export function SekumRoute({ children }: RouteGuardProps) {
  const location = useLocation();
  const authed = isAuthenticated();
  const sekum = isSekumUser();

  useEffect(() => {
    if (authed && !sekum) {
      toast.error("Halaman Generate Surat khusus untuk akun Sekretaris Umum.");
    }
  }, [authed, sekum]);

  if (!authed) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (!sekum) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}
