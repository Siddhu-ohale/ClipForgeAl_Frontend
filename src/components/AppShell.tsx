"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  Film,
  FolderKanban,
  HardDrive,
  Home,
  LogOut,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  PlaySquare,
  Plus,
  PlusSquare,
  Settings,
  X,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { clearCachedAuthToken, getClientAuthToken } from "@/lib/api";
import { cn } from "@/lib/utils";

const SIDEBAR_STORAGE_KEY = "clipforge_sidebar_collapsed";
const sidebarListeners = new Set<() => void>();

function subscribeSidebar(listener: () => void): () => void {
  sidebarListeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SIDEBAR_STORAGE_KEY) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      sidebarListeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    sidebarListeners.delete(listener);
  };
}

function getSidebarSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getSidebarServerSnapshot(): boolean {
  return false;
}

function setSidebarCollapsedStorage(next: boolean): void {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
  } catch {
    // ignore storage errors
  }
  for (const listener of sidebarListeners) {
    listener();
  }
}

const DESKTOP_NAV_LINKS: Array<{
  href: string;
  label: string;
  icon: LucideIcon;
}> = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/projects", label: "My Projects", icon: FolderKanban },
  { href: "/shorts", label: "Generated Shorts", icon: Film },
  { href: "/storage", label: "Cloud Storage", icon: HardDrive },
  { href: "/youtube", label: "YouTube Publishing", icon: PlaySquare },
  { href: "/settings", label: "Settings", icon: Settings },
];

const MOBILE_DRAWER_LINKS: Array<{
  href: string;
  label: string;
  icon: LucideIcon;
}> = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/projects/new", label: "New Project", icon: PlusSquare },
  { href: "/projects", label: "My Projects", icon: FolderKanban },
  { href: "/shorts", label: "Generated Shorts", icon: Film },
  { href: "/storage", label: "Cloud Storage", icon: HardDrive },
  { href: "/youtube", label: "YouTube Publishing", icon: PlaySquare },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isLinkActive(pathname: string, href: string): boolean {
  if (href === "/projects") {
    return (
      pathname === "/projects" ||
      (pathname.startsWith("/projects/") && pathname !== "/projects/new")
    );
  }
  if (href === "/shorts") {
    return pathname === "/shorts" || pathname.startsWith("/clips/");
  }
  return pathname === href;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const collapsed = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    getSidebarServerSnapshot
  );

  useEffect(() => {
    void getClientAuthToken();
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      clearCachedAuthToken();
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const isCreateActive = pathname === "/projects/new";

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-white text-[#111111]">
      {/* Desktop Left Sidebar (768px and up): Sticky, non-scrolling, collapsible to icons only */}
      <aside
        aria-label="Desktop sidebar"
        className={cn(
          "hidden md:sticky md:top-0 md:h-[100dvh] md:overflow-hidden md:flex md:shrink-0 md:flex-col md:justify-between bg-[#f4f4f5] py-4 border-r border-[#e4e4e7]/60 transition-[width,padding] duration-200 select-none",
          collapsed ? "md:w-[76px] px-2.5" : "md:w-[232px] px-3.5"
        )}
      >
        <div className="flex flex-col min-h-0">
          {/* Brand + Minimize/Expand Toggle */}
          {collapsed ? (
            <div className="flex flex-col items-center gap-2 pb-3 border-b border-[#e4e4e7]/70">
              <BrandLogo href="/dashboard" size="sm" iconOnly />
              <button
                type="button"
                onClick={() => setSidebarCollapsedStorage(false)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="w-9 h-9 rounded-[8px] flex items-center justify-center text-[#52525b] hover:text-[#111111] hover:bg-white transition-colors cursor-pointer"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 px-1.5 pb-4 border-b border-[#e4e4e7]/70">
              <BrandLogo href="/dashboard" size="md" />
              <button
                type="button"
                onClick={() => setSidebarCollapsedStorage(true)}
                aria-label="Minimize sidebar"
                title="Minimize sidebar"
                className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#52525b] hover:text-[#111111] hover:bg-white transition-colors cursor-pointer shrink-0"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Create New CTA */}
          <div className="mt-3 mb-2.5">
            <Link
              href="/projects/new"
              title="New Project"
              aria-label="New Project"
              className={cn(
                "flex items-center font-semibold text-[14px] rounded-[10px] transition-colors",
                isCreateActive
                  ? "bg-[#5b38e8] text-white shadow-sm ring-2 ring-[#6D4AFF]/30"
                  : "bg-[#6D4AFF] hover:bg-[#5b38e8] text-white shadow-sm",
                collapsed
                  ? "w-11 h-11 mx-auto justify-center"
                  : "w-full px-3.5 py-2.5 gap-2.5"
              )}
            >
              <Plus className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">New Project</span>}
            </Link>
          </div>

          {/* Primary Nav Items */}
          <nav aria-label="Primary navigation" className="flex flex-col gap-1">
            {DESKTOP_NAV_LINKS.map((item) => {
              const active = isLinkActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  className={cn(
                    "flex items-center rounded-[10px] text-[14.5px] transition-colors",
                    collapsed
                      ? "w-11 h-11 mx-auto justify-center"
                      : "px-3 py-2.5 gap-3",
                    active
                      ? "bg-white text-[#111111] font-bold shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                      : "text-[#52525b] hover:text-[#111111] hover:bg-white/70"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-[18px] h-[18px] shrink-0",
                      active ? "text-[#6D4AFF]" : "text-current"
                    )}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Pinned Bottom Logout */}
        <div className="pt-2.5 border-t border-[#e4e4e7]/70 shrink-0">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title={loggingOut ? "Logging out..." : "Log out"}
            aria-label={loggingOut ? "Logging out..." : "Log out"}
            className={cn(
              "flex items-center rounded-[10px] text-[14px] font-medium text-[#52525b] hover:text-[#dc2626] hover:bg-white/80 transition-colors cursor-pointer disabled:opacity-50",
              collapsed
                ? "w-11 h-11 mx-auto justify-center"
                : "w-full px-3 py-2.5 gap-3"
            )}
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && (
              <span className="truncate">
                {loggingOut ? "Logging out..." : "Log out"}
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar (below 768px) */}
      <header className="md:hidden sticky top-0 z-20 flex items-center justify-between h-[60px] px-5 bg-white border-b border-[#e4e4e7]/70">
        <BrandLogo href="/dashboard" size="sm" />
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Menu"
          className="cf-chip min-h-[38px] px-3.5 font-medium cursor-pointer"
        >
          Menu
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-5 py-5 pb-24 md:px-10 md:py-8 md:pb-10">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar (below 768px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 flex items-center bg-white border-t border-[#e4e4e7] px-2 pt-1.5 pb-[max(12px,env(safe-area-inset-bottom))]"
      >
        <Link
          href="/dashboard"
          className={cn(
            "flex-1 flex flex-col items-center justify-center py-1 text-[11px] min-h-[44px]",
            pathname === "/dashboard"
              ? "text-[#6D4AFF] font-bold"
              : "text-[#52525b]"
          )}
        >
          <span
            className={cn(
              "w-7 h-7 rounded-[7px] flex items-center justify-center mb-0.5",
              pathname === "/dashboard"
                ? "bg-[#6D4AFF] text-white"
                : "bg-[#f4f4f5] text-[#52525b]"
            )}
          >
            <Home className="w-4 h-4" />
          </span>
          Home
        </Link>

        <Link
          href="/projects/new"
          className={cn(
            "flex-1 flex flex-col items-center justify-center py-1 text-[11px] min-h-[44px]",
            pathname === "/projects/new"
              ? "text-[#6D4AFF] font-bold"
              : "text-[#52525b]"
          )}
        >
          <span
            className={cn(
              "w-7 h-7 rounded-[7px] flex items-center justify-center mb-0.5",
              pathname === "/projects/new"
                ? "bg-[#6D4AFF] text-white"
                : "bg-[#f4f4f5] text-[#52525b]"
            )}
          >
            <PlusSquare className="w-4 h-4" />
          </span>
          New
        </Link>

        <Link
          href="/projects"
          className={cn(
            "flex-1 flex flex-col items-center justify-center py-1 text-[11px] min-h-[44px]",
            isLinkActive(pathname, "/projects")
              ? "text-[#6D4AFF] font-bold"
              : "text-[#52525b]"
          )}
        >
          <span
            className={cn(
              "w-7 h-7 rounded-[7px] flex items-center justify-center mb-0.5",
              isLinkActive(pathname, "/projects")
                ? "bg-[#6D4AFF] text-white"
                : "bg-[#f4f4f5] text-[#52525b]"
            )}
          >
            <FolderKanban className="w-4 h-4" />
          </span>
          Projects
        </Link>

        <Link
          href="/shorts"
          className={cn(
            "flex-1 flex flex-col items-center justify-center py-1 text-[11px] min-h-[44px]",
            isLinkActive(pathname, "/shorts")
              ? "text-[#6D4AFF] font-bold"
              : "text-[#52525b]"
          )}
        >
          <span
            className={cn(
              "w-7 h-7 rounded-[7px] flex items-center justify-center mb-0.5",
              isLinkActive(pathname, "/shorts")
                ? "bg-[#6D4AFF] text-white"
                : "bg-[#f4f4f5] text-[#52525b]"
            )}
          >
            <Film className="w-4 h-4" />
          </span>
          Shorts
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="More"
          className={cn(
            "flex-1 flex flex-col items-center justify-center py-1 text-[11px] min-h-[44px] cursor-pointer",
            menuOpen ? "text-[#6D4AFF] font-bold" : "text-[#52525b]"
          )}
        >
          <span
            className={cn(
              "w-7 h-7 rounded-[7px] flex items-center justify-center mb-0.5",
              menuOpen
                ? "bg-[#6D4AFF] text-white"
                : "bg-[#f4f4f5] text-[#52525b]"
            )}
          >
            <MoreHorizontal className="w-4 h-4" />
          </span>
          More
        </button>
      </nav>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex justify-end bg-black/35">
          <div
            className="w-[280px] max-w-[85vw] h-full bg-white p-5 flex flex-col justify-between shadow-xl"
            role="dialog"
            aria-label="Navigation menu"
          >
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#e4e4e7]">
                <BrandLogo href="/dashboard" size="sm" />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-10 h-10 rounded-full border border-[#d4d4d8] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="mt-4 flex flex-col gap-1">
                {MOBILE_DRAWER_LINKS.map((item) => {
                  const active = isLinkActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-[10px] text-[15px]",
                        active
                          ? "bg-[#EDE9FE] text-[#6D4AFF] font-bold"
                          : "text-[#111111] hover:bg-[#f4f4f5]"
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="cf-btn-secondary w-full min-h-[44px] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{loggingOut ? "Logging out..." : "Log out"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
