import { cn } from "@/lib/utils";
import { isSekumUser } from "@/lib/auth";
import {
  CONTACT_PERSONS,
  EXTERNAL_LINKS,
  buildWhatsAppUrl,
} from "@/lib/constants";
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  File,
  FileDown,
  FileUp,
  FolderOpen,
  Info,
  LayoutDashboard,
  List,
  Mail,
  Menu,
  MessageCircle,
  PenTool,
  Settings,
  User,
  X,
  PackageOpen,
  ShieldPlus,
  FileSignature,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
}

interface MenuItem {
  icon: React.ReactNode;
  label: string;
  path?: string;
  external?: boolean;
  requiresSekum?: boolean;
  children?: {
    icon: React.ReactNode;
    label: string;
    path: string;
    external?: boolean;
  }[];
}

const buildMenuItems = (): MenuItem[] => [
  {
    icon: <User size={20} />,
    label: "Profile",
    path: "/profile",
  },
  {
    icon: <LayoutDashboard size={20} />,
    label: "Dashboard",
    path: "/dashboard",
  },
  {
    icon: <Calendar size={20} />,
    label: "Kalender Proker",
    path: "/calendar",
  },
  {
    icon: <Info size={20} />,
    label: "Kenal Administrasi",
    path: "/kenal-administrasi",
  },
  {
    icon: <PackageOpen size={20} />,
    label: "Inventaris Sekre",
    path: EXTERNAL_LINKS.INVENTARIS,
    external: true,
  },
  {
    icon: <FolderOpen size={20} />,
    label: "Template",
    children: [
      {
        icon: <PenTool size={18} />,
        label: "Notulensi",
        path: "/template/notulensi",
      },
      {
        icon: <FileUp size={18} />,
        label: "Proposal",
        path: "/template/proposal",
      },
      {
        icon: <FileDown size={18} />,
        label: "LPJ",
        path: "/template/lpj",
      },
      {
        icon: <ClipboardCheck size={18} />,
        label: "Presensi",
        path: "/template/presensi",
      },
      {
        icon: <Mail size={18} />,
        label: "Persuratan",
        path: "/template/persuratan",
      },
      {
        icon: <ShieldPlus size={18} />,
        label: "ARK",
        path: "/template/ARK",
      },
    ],
  },
  {
    icon: <File size={20} />,
    label: "Request Surat",
    children: [
      {
        icon: <File size={18} />,
        label: "SOP Request Surat",
        path: "/sop-request",
      },
      {
        icon: <List size={18} />,
        label: "Form Request",
        path: "/form-request",
      },
    ],
  },
  {
    icon: <FileSignature size={20} />,
    label: "Generate Surat",
    path: "/generate-surat",
    requiresSekum: true,
  },
  {
    icon: <MessageCircle size={20} />,
    label: "Contact Person",
    children: CONTACT_PERSONS.map((cp) => ({
      icon: <MessageCircle size={18} />,
      label: `Chat ${cp.name}`,
      path: buildWhatsAppUrl(
        cp.phone,
        `Halo ${cp.name}, aku mau tanya dong tentang (Pertanyaanmu)`
      ),
      external: true,
    })),
  },
];

export const Sidebar = ({ isOpen, onToggle, onNavigate }: SidebarProps) => {
  const location = useLocation();
  const [expandedMenus, setExpandedMenus] = useState<string[]>([
    "Request Surat",
    "Contact Person",
  ]);

  const isSekum = isSekumUser();
  const menuItems = useMemo(() => buildMenuItems(), []);

  const toggleMenu = (label: string) => {
    if (!isOpen) {
      onToggle();
      setExpandedMenus((prev) => (prev.includes(label) ? prev : [...prev, label]));
      return;
    }
    setExpandedMenus((prev) =>
      prev.includes(label)
        ? prev.filter((item) => item !== label)
        : [...prev, label]
    );
  };

  const isActive = (path?: string) => {
    if (!path) return false;
    const currentPath = location.pathname.toLowerCase();
    const targetPath = path.toLowerCase();
    return currentPath === targetPath || currentPath.startsWith(targetPath + "/");
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/25 backdrop-blur-sm z-40 lg:hidden"
          onClick={onToggle}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-50 h-full bg-gradient-sidebar transition-all duration-300 ease-in-out overflow-hidden shrink-0",
          isOpen
            ? "w-64 translate-x-0 shadow-xl lg:shadow-none"
            : "w-0 -translate-x-full lg:translate-x-0 lg:w-20",
          "lg:sticky lg:top-0 lg:h-screen"
        )}
        aria-label="Navigasi utama"
      >
        <div
          className={cn("h-full flex flex-col w-64 lg:w-full", !isOpen && "lg:items-center")}
        >
          {/* Header */}
          <div className="p-4 flex items-center justify-between border-b border-sidebar-border/30 min-h-[73px]">
            {isOpen && (
              <Link
                to="/dashboard"
                onClick={onNavigate}
                className="flex items-center gap-3 group"
              >
                <div className="w-10 h-10 rounded-full bg-pink-pastel flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                  <Calendar size={20} className="text-white" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-foreground font-bold text-sm leading-tight">
                    Sistem Sekre
                  </h1>
                  <p className="text-foreground/60 text-xs">
                    E-MAILKOMP 2026
                  </p>
                </div>
              </Link>
            )}
            <button
              type="button"
              onClick={onToggle}
              aria-label={isOpen ? "Tutup sidebar" : "Buka sidebar"}
              className="p-2 rounded-xl hover:bg-white/50 transition-colors text-foreground"
            >
              {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto py-4 px-3 scrollbar-pastel w-full">
            <ul className="space-y-1">
              {menuItems
                .filter((item) => !item.requiresSekum || isSekum)
                .map((item) => (
                  <li key={item.label}>
                    {item.children ? (
                      <div>
                        <button
                          type="button"
                          onClick={() => toggleMenu(item.label)}
                          title={!isOpen ? item.label : undefined}
                          className={cn(
                            "w-full menu-item justify-between",
                            !isOpen && "lg:justify-center lg:px-3"
                          )}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="shrink-0">{item.icon}</span>
                            {isOpen && (
                              <span className="text-sm truncate">{item.label}</span>
                            )}
                          </div>
                          {isOpen && (
                            <span className="text-foreground/60 shrink-0">
                              {expandedMenus.includes(item.label) ? (
                                <ChevronDown size={16} />
                              ) : (
                                <ChevronRight size={16} />
                              )}
                            </span>
                          )}
                        </button>
                        {isOpen && expandedMenus.includes(item.label) && (
                          <ul className="ml-4 mt-1 space-y-1 border-l border-white/40 pl-2">
                            {item.children.map((child) => (
                              <li key={child.label}>
                                {child.external ? (
                                  <a
                                    href={child.path}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={onNavigate}
                                    className={cn(
                                      "menu-item text-sm",
                                      child.label.includes("Chat") &&
                                        "hover:bg-whatsapp-pastel/30"
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        "shrink-0",
                                        child.label.includes("Chat") &&
                                          "text-whatsapp"
                                      )}
                                    >
                                      {child.icon}
                                    </span>
                                    <span className="truncate">{child.label}</span>
                                  </a>
                                ) : (
                                  <Link
                                    to={child.path}
                                    onClick={onNavigate}
                                    className={cn(
                                      "menu-item text-sm",
                                      isActive(child.path) && "active"
                                    )}
                                  >
                                    <span className="shrink-0">{child.icon}</span>
                                    <span className="text-sm truncate">
                                      {child.label}
                                    </span>
                                  </Link>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ) : item.external || item.path?.startsWith("http") ? (
                      <a
                        href={item.path}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={!isOpen ? item.label : undefined}
                        onClick={onNavigate}
                        className={cn(
                          "menu-item",
                          !isOpen && "lg:justify-center lg:px-3"
                        )}
                      >
                        <span className="shrink-0">{item.icon}</span>
                        {isOpen && (
                          <span className="text-sm truncate">{item.label}</span>
                        )}
                      </a>
                    ) : (
                      <Link
                        to={item.path!}
                        title={!isOpen ? item.label : undefined}
                        onClick={onNavigate}
                        className={cn(
                          "menu-item",
                          isActive(item.path) && "active",
                          !isOpen && "lg:justify-center lg:px-3"
                        )}
                      >
                        <span className="shrink-0">{item.icon}</span>
                        {isOpen && (
                          <span className="text-sm truncate">{item.label}</span>
                        )}
                      </Link>
                    )}
                  </li>
                ))}
            </ul>
          </nav>

          {/* Footer - Settings */}
          <div className="p-3 border-t border-sidebar-border/30 w-full">
            <Link
              to="/settings"
              title={!isOpen ? "Pengaturan" : undefined}
              onClick={onNavigate}
              className={cn(
                "menu-item",
                isActive("/settings") && "active",
                !isOpen && "lg:justify-center lg:px-3"
              )}
            >
              <Settings size={20} className="shrink-0" />
              {isOpen && <span className="text-sm">Pengaturan</span>}
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
};
