"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package, ShoppingCart, LayoutDashboard, Shield, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Package },
  { href: "/orders", label: "Orders", icon: ShoppingCart },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const sidebarWidth = collapsed ? 80 : 256;

  return (
    <>
      <aside
        className="hidden md:flex md:flex-col md:fixed md:inset-y-0 z-50 transition-all duration-300"
        style={{
          width: sidebarWidth,
          backgroundColor: "var(--sidebar)",
          color: "var(--sidebar-foreground)",
        }}
      >
        <div
          className="flex items-center h-16 px-5 border-b"
          style={{ borderColor: "var(--sidebar-muted)" }}
        >
          <motion.div
            className="flex items-center gap-3"
            layout
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: "var(--sidebar-active)" }}
            >
              <Shield size={18} color="#0A0F33" strokeWidth={2.5} />
            </div>
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  className="font-bold text-base whitespace-nowrap overflow-hidden"
                >
                  FoamAdmin
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        <nav className="flex-1 px-3 py-6 space-y-1.5">
          {navItems.map((item, i) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <motion.div
                key={item.href}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1, type: "spring", stiffness: 200 }}
              >
                <Link
                  href={item.href}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative"
                  style={{
                    backgroundColor: active ? "var(--sidebar-muted)" : "transparent",
                    color: active ? "#ffffff" : "rgba(255,255,255,0.6)",
                  }}
                  onMouseEnter={(e) => {
                    if (!active) {
                      e.currentTarget.style.backgroundColor = "var(--sidebar-muted)";
                      e.currentTarget.style.color = "#ffffff";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!active) {
                      e.currentTarget.style.backgroundColor = "transparent";
                      e.currentTarget.style.color = "rgba(255,255,255,0.6)";
                    }
                  }}
                >
                  <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
                  <AnimatePresence>
                    {!collapsed && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      >
                        {item.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {active && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute right-2 w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: "var(--sidebar-active)" }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                </Link>
              </motion.div>
            );
          })}
        </nav>

        <div className="px-3 pb-6">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex items-center justify-center w-full gap-2 px-3 py-2.5 rounded-xl text-sm transition-all duration-200"
            style={{
              color: "rgba(255,255,255,0.5)",
              backgroundColor: "transparent",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "var(--sidebar-muted)";
              e.currentTarget.style.color = "#ffffff";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
              e.currentTarget.style.color = "rgba(255,255,255,0.5)";
            }}
          >
            {collapsed ? <ChevronRight size={18} /> : <><ChevronLeft size={18} /> Collapse</>}
          </button>
        </div>
      </aside>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40"
        style={{ backgroundColor: "var(--sidebar)" }}
      >
        <div className="flex items-center justify-around h-16 px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center gap-0.5 px-3 py-1 text-xs font-medium transition-colors relative"
                style={{ color: active ? "var(--sidebar-active)" : "rgba(255,255,255,0.5)" }}
              >
                <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
                {item.label}
                {active && (
                  <motion.div
                    layoutId="mobileActiveTab"
                    className="absolute -top-0.5 w-8 h-0.5 rounded-full"
                    style={{ backgroundColor: "var(--sidebar-active)" }}
                  />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
