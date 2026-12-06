import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { isAuthenticated } from "@/lib/auth";

const NotFound = () => {
  const location = useLocation();
  const target = isAuthenticated() ? "/dashboard" : "/login";

  useEffect(() => {
    console.warn("[404] Route tidak ditemukan:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="card-pastel max-w-md w-full p-8 text-center space-y-5 animate-scale-in">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-baby-blue via-lavender to-pink-pastel text-white flex items-center justify-center mx-auto shadow-soft">
          <Compass size={38} />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-pink-pastel mb-1">
            Error 404
          </p>
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Halaman Tidak Ditemukan
          </h1>
          <p className="text-sm text-muted-foreground">
            Alamat{" "}
            <code className="px-1.5 py-0.5 rounded bg-muted text-xs font-mono">
              {location.pathname}
            </code>{" "}
            tidak tersedia di WebSekre E-MAILKOMP.
          </p>
        </div>
        <Link
          to={target}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-baby-blue to-pink-pastel text-white font-semibold shadow-button hover:opacity-95 transition-opacity"
        >
          <ArrowLeft size={16} />
          {isAuthenticated() ? "Kembali ke Dashboard" : "Kembali ke Login"}
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
