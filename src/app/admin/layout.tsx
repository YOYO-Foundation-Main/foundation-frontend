"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FiGrid, FiHeart, FiFlag, FiCalendar,
  FiFileText,FiUsers, FiLogOut, FiChevronDown,
  FiPackage, FiDollarSign, FiMenu, FiX, FiShield, FiTarget,  FiPlusCircle,
  FiCheckCircle,
} from "react-icons/fi";
import { FaRupeeSign,FaHandHoldingHeart} from "react-icons/fa";

import { useAdminStore } from "@/features/admin/store/admin.store";
import {
  adminLogout,
} from "@/features/admin/api/admin.api";
import { Contact, FolderTree, ImageIcon, Settings } from "lucide-react";

const NAV = [
  // ───── OVERVIEW ─────
  { label: "Dashboard", href: "/admin/dashboard", icon: FiGrid },

  // ───── CORE ─────
  {
    label: "Campaigns",
    icon: FiTarget,
    children: [
      { label: "All Campaigns", href: "/admin/campaigns" },
      { label: "Analytics", href: "/admin/campaigns/analytics" },
    ],
  },

  { label: "Causes", href: "/admin/causes", icon: FiHeart },

  {
    label: "Donations",
    icon: FaRupeeSign,
    children: [
      { label: "All Donations", href: "/admin/donations" },
      { label: "Top Donors", href: "/admin/top-donors" },
    ],
  },

  { label: "Product Category", href: "/admin/product-categories", icon: FolderTree },


  { label: "Products", href: "/admin/products", icon: FiPackage },

  // ───── USERS & TRUST ─────
  { label: "Users", href: "/admin/users", icon: FiUsers },
  { label: "KYC Verification", href: "/admin/kyc", icon: FiCheckCircle },

  // -------NGO---------------------
  { label: "NGO Verification ", href: "/admin/ngos", icon: FaHandHoldingHeart },

     //--Ngo queries data-------------
  { label: "NGO Queries", href: "/admin/ngo-queries", icon: Contact },


  // ───── CONTENT ─────
  { label: "Blogs", href: "/admin/blogs", icon: FiFileText },

  { label: "News", href: "/admin/News", icon: FiPlusCircle },

  { label: "Events", href: "/admin/events", icon: FiCalendar },

  // ───── SUPPORT ─────
  { label: "Contact Queries", href: "/admin/contacts", icon: Contact },

  // ───── Volunteers Admin (optional upgrade) ─────
  { label: "Volunteers", href: "/admin/volunteer", icon: FiUsers },

  //platform settings
  { label: "Platform Settings", href: "/admin/platform-setting", icon: Settings },

  // gallery
  { label: "Gallery", href: "/admin/gallery", icon: ImageIcon },

];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isSuperAdminRoute = pathname.startsWith("/admin/super");
  const isLoginPage = pathname === "/admin/login";
  const router = useRouter();
  const { admin, logoutAdmin } = useAdminStore();

  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const navigation = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) navigation.current?.close();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);


  // const handleLogout = () => {
  //   logoutAdmin();
  //   router.push("/admin/login");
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

  const firstLetter = admin?.email?.charAt(0)?.toUpperCase() || "A";

  // Close mobile menu when route changes
  useEffect(() => {
    navigation.current?.close();
  }, [pathname]);

  // useEffect(() => {
  //   if (!admin && !isLoginPage) {
  //     router.replace("/admin/login");
  //   }
  // }, [admin, isLoginPage, router]);
  // useEffect(() => {
  //   if (!admin && !isLoginPage && !isSuperAdminRoute) {
  //     router.replace("/admin/login");
  //   }
  // }, [admin, isLoginPage, isSuperAdminRoute, router]);

  if (isLoginPage || isSuperAdminRoute) {
    return <>{children}</>;
  }

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="px-4 sm:px-5 py-4 sm:py-5 border-b border-gray-100">
        <p className="text-sm sm:text-base font-bold text-gray-800">YOYO Foundation</p>
      </div>

      {/* Nav */}
      <nav aria-label="Admin navigation" className="space-y-0.5 px-2 py-4 sm:px-3">
        {NAV.map((item) => {
          if (item.children) {
            const isGroupActive = item.children.some((c) => pathname === c.href);
            const isOpen = openGroup === item.label || isGroupActive;
            return (
              <div key={item.label}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenGroup(isOpen ? null : item.label)}
                  className={`w-full flex items-center justify-between px-2 sm:px-3 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-medium transition ${isGroupActive ? "bg-blue-50 text-blue-600" : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                    }`}
                >
                  <div className="flex items-center gap-2 sm:gap-3">
                    <item.icon size={14} />
                    {item.label}
                  </div>
                  <FiChevronDown size={12} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <div className="ml-6 sm:ml-8 mt-0.5 space-y-0.5">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        aria-current={pathname === child.href ? "page" : undefined}
                        onClick={() => navigation.current?.close()}
                        className={`block px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm transition ${pathname === child.href
                          ? "bg-blue-50 text-blue-600 font-medium"
                          : "text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                          }`}
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href!}
              aria-current={isActive ? "page" : undefined}
              onClick={() => navigation.current?.close()}
              className={`flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-medium transition ${isActive
                ? "bg-blue-50 text-blue-600"
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                }`}
            >
              <item.icon size={14} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Upgrade banner */}
      <div className="mx-2 sm:mx-3 mb-3 p-3 sm:p-4 bg-[#D7ECF7] rounded-xl text-[#334E79]">
        <p className="text-[10px] sm:text-xs font-bold mb-1">YOYO Foundation<br />Just Got an Upgrade</p>
        <p className="text-[8px] sm:text-[10px] opacity-80 mb-2">Fresh, faster, and better tools for productivity</p>
        {/* <button className="w-full bg-[#334E79] text-[#FFFFFF] text-[10px] sm:text-xs font-semibold py-1.5 rounded-lg">
          Try the New Version
        </button> */}
      </div>

    </>
  );

  return (
    <div className="min-h-screen bg-[#F0F2F6] flex">

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[220px] overflow-y-auto border-r border-gray-100 bg-white shadow-sm lg:block">
        {sidebarContent}
      </aside>

      <dialog
        ref={navigation}
        id="admin-navigation"
        aria-label="Admin menu"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[260px] max-w-[85vw] overflow-y-auto border-r border-gray-100 bg-white shadow-xl backdrop:bg-black/50"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="min-h-full">
          <div className="sticky top-0 z-10 flex justify-end border-b border-gray-100 bg-white px-3 py-1">
            <button type="button" aria-label="Close navigation" onClick={() => navigation.current?.close()} className="grid size-11 place-items-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
              <FiX size={20} aria-hidden="true" />
            </button>
          </div>
          {sidebarContent}
        </div>
      </dialog>

      {/* MAIN */}
      <main className="min-h-screen min-w-0 flex-1 lg:ml-[220px]">

        {/* Top bar */}
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-gray-100 bg-white px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {/* Mobile menu button */}
            <button
              type="button"
              aria-label="Open navigation"
              aria-haspopup="dialog"
              aria-controls="admin-navigation"
              onClick={() => navigation.current?.showModal()}
              className="grid size-11 shrink-0 place-items-center rounded-lg text-gray-500 transition hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600 lg:hidden"
            >
              <FiMenu size={20} aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-gray-800 sm:text-base">Dashboard</h1>
              <p className="hidden truncate text-xs text-gray-400 sm:block">
                Hello {admin?.email?.split("@")[0]},
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-3">


            {/* Mobile search icon */}
            <button className="md:hidden p-2 text-gray-400 hover:bg-gray-100 rounded-lg">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
            </button>

            <details className="relative">
              <summary aria-label="Admin account" className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-orange-400 text-sm font-bold text-white">{firstLetter}</span>
                <span className="hidden min-w-0 max-w-36 sm:block">
                  <span className="block truncate text-xs font-semibold text-gray-700">{admin?.email?.split("@")[0] || "Admin"}</span>
                  <span className="block text-[10px] text-gray-400">Admin</span>
                </span>
              </summary>
              <div className="absolute right-0 z-50 mt-1 w-40 rounded-xl border border-gray-100 bg-white shadow-lg">
                <button type="button" onClick={handleLogout} className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-sm text-red-500 transition hover:bg-red-50">
                  <FiLogOut size={16} aria-hidden="true" />
                  Logout
                </button>
              </div>
            </details>

          </div>
        </div>

        {/* Page content */}
        <div className="p-3 sm:p-4 md:p-6">{children}</div>

        {/* Footer */}
        <div className="px-3 sm:px-4 md:px-6 py-4 border-t border-gray-100 bg-white text-[10px] sm:text-xs text-gray-400 flex flex-wrap justify-between gap-2">
          <span>Copyright © 2026 YOYO Foundation</span>
          <span className="flex flex-wrap gap-2 sm:gap-3">
            <span className="hidden sm:inline">·</span>
            Privacy Policy
            <span>·</span>
            Terms and conditions
            <span>·</span>
            Contact
          </span>
        </div>
      </main>
    </div>
  );
}