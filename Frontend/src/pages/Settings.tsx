import { MainLayout } from "@/components/layout/MainLayout";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { logoutSession } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import { CONTACT_PERSONS, buildWhatsAppUrl } from "@/lib/constants";
import {
  HelpCircle,
  LogOut,
  Settings as SettingsIcon,
  MessageCircle,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface SettingItemProps {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  description: string;
  action?: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
}

const SettingItem = ({
  icon,
  iconBg,
  title,
  description,
  action,
  onClick,
  danger,
  disabled,
}: SettingItemProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={cn(
      "w-full text-left card-pastel p-5 flex items-center gap-4 transition-all group",
      onClick &&
        "cursor-pointer hover:shadow-card hover:scale-[1.01] active:scale-[0.99]",
      danger &&
        "border border-destructive/20 bg-destructive/5 hover:bg-destructive/10",
      disabled && "opacity-60 pointer-events-none"
    )}
  >
    <div
      className={cn(
        "w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105",
        iconBg
      )}
    >
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <h3
        className={cn(
          "font-bold text-base md:text-lg",
          danger ? "text-destructive" : "text-foreground"
        )}
      >
        {title}
      </h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
    {action ?? (
      <ChevronRight
        size={18}
        className={cn(
          "shrink-0 transition-transform group-hover:translate-x-0.5",
          danger ? "text-destructive/60" : "text-muted-foreground/60"
        )}
      />
    )}
  </button>
);

export default function Settings() {
  const navigate = useNavigate();
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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

  const handleContactAdmin = (adminName: string, adminPhone: string) => {
    const userName = getStoredUser()?.name || "Pengurus";
    const msg = `Halo ${adminName}, aku ${userName} butuh bantuan tentang web sekre.`;
    window.open(
      buildWhatsAppUrl(adminPhone, msg),
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto animate-fade-in pb-10">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-lavender/40 rounded-2xl flex items-center justify-center shadow-sm">
            <SettingsIcon size={24} className="text-lavender-dark" />
          </div>
          <div>
            <h1 className="font-bold text-foreground text-2xl">Pengaturan</h1>
            <p className="text-muted-foreground text-sm">
              Pusat kendali aplikasi WebSekre E-MAILKOMP 2026
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <SettingItem
            icon={<HelpCircle size={22} className="text-pink-pastel" />}
            iconBg="bg-pink-pastel/25"
            title="Pusat Bantuan"
            description="Hubungi admin jika ada kendala sistem"
            onClick={() => setIsHelpOpen(true)}
          />

          <SettingItem
            icon={<LogOut size={22} className="text-destructive" />}
            iconBg="bg-destructive/10"
            title={isLoggingOut ? "Sedang Keluar..." : "Keluar"}
            description="Akhiri sesi login Anda secara aman"
            onClick={handleLogout}
            disabled={isLoggingOut}
            danger
          />
        </div>
      </div>

      {/* POPUP PILIH CP (Contact Person) */}
      <Dialog open={isHelpOpen} onOpenChange={setIsHelpOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl border-0 shadow-2xl bg-white/95 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <HelpCircle className="text-pink-pastel" />
              Butuh Bantuan?
            </DialogTitle>
            <DialogDescription>
              Pilih admin yang ingin Anda hubungi via WhatsApp:
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            {CONTACT_PERSONS.map((admin) => (
              <button
                key={admin.id}
                type="button"
                onClick={() => handleContactAdmin(admin.name, admin.phone)}
                className="flex items-center justify-between w-full p-4 rounded-2xl border border-transparent bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#075E54] transition-all group active:scale-95"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-[#25D366] text-white rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <MessageCircle size={24} fill="white" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold uppercase opacity-75 tracking-wider">
                      {admin.role}
                    </p>
                    <p className="font-bold text-lg leading-tight">
                      {admin.name}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold bg-white/70 px-3 py-1.5 rounded-lg shadow-sm">
                  Chat
                </span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
