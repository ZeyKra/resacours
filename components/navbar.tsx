"use client";
import Link from "next/link";
import { useState, useEffect } from "react";

export default function Navbar() {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        // Attempt to read persisted preference
        const pref = typeof window !== 'undefined' ? localStorage.getItem('theme') : null;
        if (pref === 'dark') {
            document.documentElement.classList.add('dark');
        }
    }, []);


    return (
        <nav className="w-full border-b border-zinc-200 dark:border-zinc-700 bg-white/90 dark:bg-zinc-900/80 backdrop-blur supports-backdrop-filter:bg-white/70 dark:supports-backdrop-filter:bg-zinc-900/60">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex h-14 items-center justify-between">
                {/* Brand */}
                <div className="flex items-center gap-2">
                    <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">ResaCours</span>
                </div>

                {/* Links */}
                <div className="hidden md:flex items-center gap-6 text-sm font-medium">
                    <Link href="/calendar" className="text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">
                        Calendrier
                    </Link>
                    <Link href="/statistics" className="text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors">
                        Statistiques
                    </Link>
                </div>

                {/* Right side actions */}
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        className="md:hidden h-9 px-3 rounded-md border border-zinc-300 dark:border-zinc-600 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
                        aria-label="Menu"
                        onClick={() => alert('Menu mobile à implémenter')}
                    >
                        Menu
                    </button>
                </div>
            </div>
        </nav>
    );
}