import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RealtimeClock } from "@/components/common/RealtimeClock";
import { logoutSession } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import { getLogoByEmail, getRoleDisplayLabel } from "@/lib/constants";
import { LogOut, Menu, Settings, User } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface HeaderProps {
  onMenuClick?: () => void;
}

export const Header = ({ onMenuClick }: HeaderProps) => {
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const user = getStoredUser();
  const userName = user?.name || "Pengurus";
  const firstName = userName.split(" ")[0] || "Pengurus";
  const userImg = getLogoByEmail(user?.email);
  const roleLabel = getRoleDisplayLabel(user?.email);
  const userInitials = userName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logoutSession();
      toast.success("Berhasil keluar dari sesi.");
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="sticky top-0 z-30 mx-3 md:mx-4 mt-3 md:mt-4">
      {/* Subtle Pastel Gradient Ring (refined from old glitch border while keeping pastel charm) */}
      <div className="relative rounded-3xl p-[2px] bg-gradient-to-r from-baby-blue via-lavender to-pink-pastel shadow-soft">
        <header className="relative bg-card/95 backdrop-blur-md rounded-[calc(1.5rem-2px)] flex items-center justify-between gap-3 px-4 md:px-6 py-3.5 md:py-4">
          <div className="flex items-center gap-3 min-w-0">
            {onMenuClick && (
              <button
                type="button"
                onClick={onMenuClick}
                aria-label="Buka menu navigasi"
                className="lg:hidden p-2 -ml-1 rounded-xl bg-baby-blue/20 hover:bg-baby-blue/35 text-foreground transition-colors shrink-0"
              >
                <Menu size={20} />
              </button>
            )}

            <div className="min-w-0">
              <h1 className="text-lg md:text-2xl font-bold text-foreground truncate tracking-tight">
                Halo,{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-baby-blue via-lavender-dark to-pink-pastel">
                  {firstName}
                </span>
                <span className="inline-block ml-1.5" aria-hidden="true">
                  ✨
                </span>
              </h1>
              <p className="hidden sm:block text-xs text-muted-foreground truncate">
                {roleLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:block">
              <RealtimeClock compact />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Menu akun pengguna"
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-pastel/60"
                >
                  <Avatar className="w-10 h-10 ring-2 ring-baby-blue/50 hover:ring-pink-pastel/70 transition-all p-0.5 cursor-pointer hover:scale-105 duration-150 bg-white">
                    <AvatarImage src={userImg} alt={userName} className="object-contain" />
                    <AvatarFallback className="bg-lavender text-foreground font-semibold">
                      {userInitials || "EM"}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-60 rounded-2xl p-2 bg-white shadow-card border border-border/60 text-foreground"
              >
                <DropdownMenuLabel className="pb-1">Akun Saya</DropdownMenuLabel>
                <div className="px-2 pb-2">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {userName}
                  </p>
                  {user?.email && (
                    <p className="text-xs text-muted-foreground truncate">
                      {user.email}
                    </p>
                  )}
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => navigate("/profile")}
                  className="cursor-pointer rounded-xl"
                >
                  <User className="mr-2 h-4 w-4 text-pink-pastel" />
                  <span>Profil Saya</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate("/settings")}
                  className="cursor-pointer rounded-xl"
                >
                  <Settings className="mr-2 h-4 w-4 text-lavender-dark" />
                  <span>Pengaturan</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="text-destructive focus:text-destructive cursor-pointer rounded-xl hover:bg-red-50 focus:bg-red-50"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{isLoggingOut ? "Keluar..." : "Keluar"}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
      </div>
    </div>
  );
};
