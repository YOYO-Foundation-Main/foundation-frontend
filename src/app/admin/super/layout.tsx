
"use client";
import { languages, SuperAdminLanguageProvider, useSuperAdminLanguage } from "@/features/super-admin/i18n/locale";
import { useEffect, useRef, useState } from "react";
import { Languages, Loader2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAdminStore } from "@/features/admin/store/admin.store";
import {
  adminLogout,
} from "@/features/admin/api/admin.api";
import {
  FiGrid,
  FiBarChart2,
  FiUsers,
  FiSettings,
  FiLogOut,
  FiShield,
  FiChevronDown,
  FiTarget,
  FiMenu,
  FiX,
} from "react-icons/fi";
import { FaRupeeSign, FaHandHoldingHeart } from "react-icons/fa";
// import { LuBuildingIcon } from "lucide-react";

const NAV = [
  {
    label: "Dashboard",
    href: "/admin/super/dashboard",
    icon: FiGrid,
  },
  {
    label: "Admin Management",
    href: "/admin/super/admins",
    icon: FiShield,
  },
  // {
  //   label: "Finance",
  //   href: "/admin/super/finance",
  //   icon: FiDollarSign,
  // },
  {
    label: "Finance",
    icon: FaRupeeSign,
    children: [
      {
        label: "Overview",
        href: "/admin/super/finance",
      },
      {
        label: "Revenue Trend",
        href: "/admin/super/finance/revenue",
      },
      {
        label: "Payments & Platform Tips",
        href: "/admin/super/finance/platform",
      },
      {
        label: "Donations",
        href: "/admin/super/finance/donations",
      },
    ],
  },
  {
    label: "NGOs",
    href: "/admin/super/ngos",
    icon: FaHandHoldingHeart,
  },
  {
    label: "Campaigns",
    icon: FiTarget,
    children: [
      {
        label: "Overview",
        href: "/admin/super/campaigns",
      },
    ]
  },
  {
    label: "Users",
    href: "/admin/super/users",
    icon: FiUsers,
  },
  {
    label: "Management Reports",
    icon: FiBarChart2,
    children: [
      { label: "Funding Risk", href: "/admin/super/management/funding-risk" },
      { label: "Event Participation", href: "/admin/super/management/event-participation" },
      { label: "Support Performance", href: "/admin/super/management/support-performance" },
    ],
  },
  {
    label: "Platform Intelligence",
    href: "/admin/super/platforminsight",
    icon: FiSettings,
  },
];

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SuperAdminLanguageProvider>
      <SuperAdminShell>{children}</SuperAdminShell>
    </SuperAdminLanguageProvider>
  );
}

function SuperAdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { language, changeLanguage, t: translateText } = useSuperAdminLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const { admin, logoutAdmin } = useAdminStore();
  // console.log("SUPER LAYOUT ADMIN:", admin);
  const [hydrated, setHydrated] = useState(false);
  const navigationDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeDrawerOnDesktop = () => {
      if (desktop.matches) navigationDialog.current?.close();
    };
    desktop.addEventListener("change", closeDrawerOnDesktop);
    return () => desktop.removeEventListener("change", closeDrawerOnDesktop);
  }, []);
  useEffect(() => {
    setHydrated(true);
  }, []);
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const expanded: Record<string, boolean> = {};

    NAV.forEach((item) => {
      if (
        item.children?.some((child) => pathname === child.href)
      ) {
        expanded[item.label] = true;
      }
    });

    setOpenMenus(expanded);
  }, [pathname]);

  const toggleMenu = (label: string) => {
    setOpenMenus((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  // const handleLogout = () => {
  //   logoutAdmin();
  //   router.replace("/admin/login");
  // };
  const handleLogout = async () => {
    try {
      await adminLogout();
    } catch (err) {
      console.error("Admin logout failed:", err);
    } finally {
      logoutAdmin();
      router.replace("/admin/login");
    }
  };

  useEffect(() => {
    if (admin && admin.role !== "SUPER_ADMIN") {
      router.replace("/admin/dashboard");
    }
  }, [admin, router]);
  // const pathname = usePathname();

  // useEffect(() => {
  //   if (
  //     pathname.startsWith("/admin/super") &&
  //     admin &&
  //     admin.role !== "SUPER_ADMIN"
  //   ) {
  //     router.replace("/admin/dashboard");
  //   }
  // }, [pathname, admin, router]);

  // if (!admin) return null;
  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 animate-spin text-red-600" />
      </div>
    );
  }

  if (!admin) {
    return null;
  }
  // Derive initials from email
  const initials = admin.email
    ? admin.email.slice(0, 2).toUpperCase()
    : "SA";

  // Derive page title from current path
  // const activeNav = NAV.find((n) => n.href === pathname);
  // const pageTitle = activeNav?.label ?? "Super Admin";

  // Derive the active sidebar item and header title
  const activeNav = NAV.find(
    (item) =>
      item.href === pathname ||
      item.children?.some((child) => child.href === pathname)
  );

  const activeChild = NAV.flatMap((item) => item.children ?? []).find(
    (child) => child.href === pathname
  );

  const pageTitle = activeChild?.label ?? activeNav?.label ?? translateText("Super Admin");

  const sidebar = (
    <>
        {/* Subtle red accent line at top */}
        <div className="h-0.5 w-full bg-gradient-to-r from-red-600 via-red-500 to-transparent" />

        {/* Brand / Logo area */}
        <div className="flex items-center gap-3 px-5 py-6 pr-13 lg:pr-5">
          <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0">
            <FiShield className="text-white" size={16} />
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-tight tracking-wide">
              YOYO Foundation
            </p>
            <p className="text-gray-500 text-xs leading-tight mt-0.5 tracking-widest uppercase">
              {translateText("Super Admin")}</p>
          </div>
        </div>

        {/* Divider */}
        <div className="mx-5 border-t border-gray-800" />

        {/* Nav label */}
        <p className="px-5 pt-5 pb-2 text-[10px] font-semibold tracking-widest uppercase text-gray-600">
          {translateText("Navigation")}</p>

        {/* Nav links */}
        <nav aria-label={translateText("Super Admin navigation")} className="flex-1 px-3 space-y-0.5">
          {NAV.map((item) => {
            // -----------------------------
            // Parent with children
            // -----------------------------
            if (item.children) {
              const expanded = openMenus[item.label];

              const parentActive = item.children.some((child) =>
                pathname === child.href
              );

              return (
                <div key={item.label}>
                  <button
                    type="button"
                    aria-expanded={Boolean(expanded)}
                    onClick={() => toggleMenu(item.label)}
                    className={`w-full group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${parentActive
                      ? "bg-red-600 text-white shadow-lg shadow-red-900/40"
                      : "text-gray-400 hover:bg-gray-800/70 hover:text-white"
                      }`}
                  >
                    <item.icon size={17} />

                    <span className="flex-1 text-left">
                      {translateText(item.label)}
                    </span>

                    <FiChevronDown
                      size={15}
                      className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""
                        }`}
                    />
                  </button>

                  <div hidden={!expanded} className="mt-1">
                    <div className="ml-6 pl-3 border-l border-gray-800 space-y-1">
                      {item.children.map((child) => {
                        const active = pathname === child.href;

                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            aria-current={active ? "page" : undefined}
                            onClick={() => navigationDialog.current?.close()}
                            className={`flex items-center rounded-lg px-3 py-2 text-sm transition ${active
                              ? "bg-red-500 text-white"
                              : "text-gray-400 hover:bg-gray-800 hover:text-white"
                              }`}
                          >
                            {translateText(child.label)}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            }

            // -----------------------------
            // Normal link
            // -----------------------------
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href!}
                aria-current={active ? "page" : undefined}
                onClick={() => navigationDialog.current?.close()}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${active
                  ? "bg-red-600 text-white shadow-lg shadow-red-900/40"
                  : "text-gray-400 hover:bg-gray-800/70 hover:text-white"
                  }`}
              >
                <item.icon size={17} />

                <span className="truncate">
                  {translateText(item.label)}
                </span>

                {active && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white/70" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom: admin profile card + logout */}
        <div className="px-3 pb-5 pt-3 space-y-2">
          <div className="mx-0 border-t border-gray-800 mb-3" />

          {/* Admin identity card */}
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gray-900">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shrink-0">
              <span className="text-white text-xs font-bold">{initials}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-white text-xs font-semibold truncate leading-tight">
                {admin.email}
              </p>
              <p className="text-red-400 text-[10px] mt-0.5 tracking-wide font-medium uppercase">
                {translateText(admin.role?.replace("_", " "))}
              </p>
            </div>
          </div>
        </div>
    </>
  );

  return (
    <div lang={language} className="flex h-dvh min-w-0 overflow-hidden bg-gray-50">
      <aside className="hidden w-64 shrink-0 flex-col overflow-y-auto bg-gray-950 lg:flex">
        {sidebar}
      </aside>

      <dialog
        ref={navigationDialog}
        id="super-admin-navigation"
        aria-label={translateText("Super Admin menu")}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto bg-gray-950 backdrop:bg-black/50"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="relative flex min-h-full flex-col">
          <button
            type="button"
            aria-label={translateText("Close navigation")}
            className="absolute right-2 top-3 grid size-11 place-items-center rounded-lg text-gray-300 hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-white"
            onClick={() => navigationDialog.current?.close()}
          >
            <FiX size={21} aria-hidden="true" />
          </button>
          {sidebar}
        </div>
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="z-10 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-gray-200 bg-white px-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              aria-label={translateText("Open navigation")}
              aria-haspopup="dialog"
              aria-controls="super-admin-navigation"
              className="grid size-11 shrink-0 place-items-center rounded-lg text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-red-600 lg:hidden"
              onClick={() => navigationDialog.current?.showModal()}
            >
              <FiMenu size={22} aria-hidden="true" />
            </button>
            {activeNav && (
              <span className="hidden size-7 shrink-0 items-center justify-center rounded-lg bg-red-50 sm:flex">
                <activeNav.icon size={14} className="text-red-600" aria-hidden="true" />
              </span>
            )}
            <span className="truncate text-sm font-bold text-gray-900 sm:text-base">{translateText(pageTitle)}</span>
          </div>

          <div className="ml-auto flex shrink-0 items-center justify-end gap-2 sm:gap-3">
            <label className="relative flex shrink-0 items-center">
              <Languages className="pointer-events-none absolute left-2 size-4 text-red-700" aria-hidden="true" />
              <select
                aria-label={translateText("Language for Super Admin")}
                value={language}
                onChange={(event) => {
                  const next = languages.find(({ id }) => id === event.target.value);
                  if (next) changeLanguage(next.id);
                }}
                className="min-h-9 max-w-28 rounded-lg border border-gray-200 bg-white pl-7 pr-1 text-xs font-semibold text-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 sm:max-w-36 sm:pr-2"
              >
                {languages.map(({ id, name }) => <option key={id} value={id} lang={id}>{name}</option>)}
              </select>
            </label>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-100 px-3 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              {translateText(admin.role?.replace("_", " "))}
            </span>

            {/* Profile hover dropdown */}
            <div className="relative group">
              <button
                type="button"
                aria-label={translateText("Open admin profile menu")}
                className="w-9 h-9 rounded-full bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center ring-2 ring-transparent group-hover:ring-red-200 transition-all"
              >
                <span className="text-white text-xs font-bold">{initials}</span>
              </button>

              {/* Dropdown menu */}
              <div className="absolute right-0 top-full z-50 hidden w-64 max-w-[calc(100vw-1.5rem)] pt-2 group-hover:block group-focus-within:block">
                <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-3">
                  <div className="px-2 py-2 border-b border-gray-100 mb-2">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {admin.email}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {translateText(admin.role?.replace("_", " "))}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <FiLogOut size={16} />
                    {translateText("Sign out")}</button>
                </div>
              </div>
            </div>
          </div>


        </header>

        {/* Page content */}
        <main className="min-h-0 min-w-0 flex-1 overflow-auto p-3 sm:p-6">
          {children}
        </main>
      </div>

    </div>
  );
}
