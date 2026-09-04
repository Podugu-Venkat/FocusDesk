"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { LayoutGrid, LogOut } from "lucide-react";
import DarkModeToggle from "./DarkModeToggle";

export default function Navbar() {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <LayoutGrid size={18} />
          </span>
          FocusDesk
        </Link>

        <div className="flex items-center gap-3">
          <DarkModeToggle />
          {session?.user && (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-slate-500 dark:text-slate-400 sm:inline">
                {session.user.name || session.user.email}
              </span>
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
