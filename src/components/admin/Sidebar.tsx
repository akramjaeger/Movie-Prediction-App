"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface SidebarItem {
  href: string;
  label: string;
  icon: string;
}

const ITEMS: SidebarItem[] = [
  { href: "/admin", label: "Overview", icon: "📊" },
  { href: "/admin/users", label: "User Management", icon: "👥" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex flex-col w-64 border-r border-black/10 bg-white h-screen sticky top-0 z-20">
      <div className="p-6 border-b border-black/10">
        <span className="h-1 w-8 bg-red-900 rounded inline-block mb-3 block"></span>
        <span className="text-xl font-black text-black tracking-tighter italic">CINE</span>
        <span className="text-xl font-black text-red-900 tracking-tighter italic">PREDICT</span>
        <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-black/40">
          Admin panel
        </p>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1">
        {ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition ${
                isActive
                  ? "bg-black text-white"
                  : "text-black/70 hover:bg-black/5 hover:text-black"
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-black/10">
        <button
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-red-900 text-sm font-semibold text-red-900 hover:bg-red-50 transition"
          onClick={() => {
            fetch("/api/auth/logout", { method: "POST", credentials: "include" }).then(() => {
              window.location.href = "/auth/login";
            });
          }}
        >
          <span>🚪</span>
          Log out
        </button>
      </div>
    </aside>
  );
}
