"use client";

import { Search, Bell, User, LogOut } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function TopBar() {
  const [searchOpen, setSearchOpen] = useState(false);
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth", { method: "DELETE" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 sm:px-6 border-b"
      style={{
        backgroundColor: "var(--card)",
        borderColor: "var(--border)",
      }}
    >
      <div className="flex items-center gap-3">
        <div className="relative hidden sm:block">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: "var(--muted-foreground)" }}
          />
          <input
            type="text"
            placeholder="Search..."
            className="h-9 w-64 rounded-xl border bg-transparent pl-9 pr-3 text-sm outline-none transition-all duration-200 focus:w-80"
            style={{
              borderColor: "var(--border)",
              color: "var(--foreground)",
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = "var(--ring)";
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = "var(--border)";
            }}
          />
        </div>
        <button
          className="sm:hidden p-2 rounded-xl"
          style={{ color: "var(--muted-foreground)" }}
          onClick={() => setSearchOpen(!searchOpen)}
        >
          <Search size={18} />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          className="relative p-2 rounded-xl transition-colors duration-200"
          style={{ color: "var(--muted-foreground)" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "var(--muted)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
          }}
        >
          <Bell size={18} />
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{ backgroundColor: "var(--accent)" }}
          />
        </button>

        <button
          className="flex items-center gap-2 px-2 py-1.5 rounded-xl transition-colors duration-200"
          style={{ color: "var(--muted-foreground)" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "var(--muted)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
          }}
        >
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: "var(--primary)" }}
          >
            <User size={14} color="var(--primary-foreground)" strokeWidth={2.5} />
          </div>
          <span className="text-sm font-medium hidden sm:block" style={{ color: "var(--foreground)" }}>
            Admin
          </span>
        </button>

        <button
          onClick={handleLogout}
          className="p-2 rounded-xl transition-colors duration-200"
          style={{ color: "var(--muted-foreground)" }}
          title="Sign out"
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "var(--muted)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
          }}
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
