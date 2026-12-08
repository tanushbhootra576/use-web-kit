"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { TOP_NAV_LINKS } from "@/lib/nav-data";
import { Menu, X, Github, Terminal, Cpu, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import GithubStarButton from "./GithubStarButton";
import SearchModal from "./SearchModal";

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <header
      className={clsx(
        "sticky top-0 z-[100] w-full transition-all duration-300",
        "border-b backdrop-blur-xl",
        scrolled
          ? "bg-[#050507]/90 border-white/[0.06] shadow-[0_1px_20px_rgba(0,0,0,0.5)]"
          : "bg-transparent border-white/[0.03]"
      )}
    >
      <div className="max-w-[1600px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
        {/* ── Left: Logo + Nav ── */}
        <div className="flex items-center gap-10">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-lg border border-accent/40 bg-accent/10 flex items-center justify-center transition-all group-hover:border-accent group-hover:bg-accent/15 group-hover:shadow-[0_0_16px_rgba(91,227,12,0.25)]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M8 5L4 12L8 19" stroke="#5BE30C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M16 5L20 12L16 19" stroke="#5BE30C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" />
              </svg>
            </div>
            <div className="flex flex-col -space-y-0.5">
              <span className="font-bold tracking-[-0.02em] text-white text-base">use-web-kit</span>
              <span className="meta-text text-zinc-400">v1.2.0</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {TOP_NAV_LINKS.map((link) => {
              const isActive = pathname === link.href || (link.href !== "/" && pathname?.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={clsx(
                    "relative px-3.5 py-2 text-[12px] font-medium tracking-[-0.01em] rounded-md transition-all duration-200",
                    isActive
                      ? "text-accent bg-accent/[0.08]"
                      : "text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.04]"
                  )}
                >
                  {link.label}
                  {isActive && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute bottom-0 left-2 right-2 h-px bg-accent/60"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* ── Right: Actions ── */}
        <div className="flex items-center gap-4">
          {/* Search Trigger */}
          <button
            onClick={() => setIsSearchOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-white/[0.02] border border-white/[0.06] rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-all group"
            title="Search Documentation (Cmd+K)"
          >
            <Search size={14} className="group-hover:text-accent transition-colors" />
            <span className="hidden sm:inline-block text-[11px] font-mono tracking-tight mr-2">Search</span>
            <span className="hidden sm:inline-block text-[11px] font-mono px-1.5 py-0.5 border border-white/10 rounded text-zinc-500 bg-white/[0.02]">⌘K</span>
          </button>

          {/* Install pill */}
          <div className="hidden lg:flex items-center gap-3 px-3.5 py-1.5 bg-white/[0.03] border border-white/[0.06] rounded-md cursor-pointer hover:border-white/[0.1] hover:bg-white/[0.05] transition-all group">
            <Terminal size={12} className="text-zinc-600 group-hover:text-accent transition-colors" />
            <span className="font-mono text-[11px] text-zinc-500 group-hover:text-zinc-300 transition-colors tracking-tight">npm i use-web-kit</span>
          </div>

          {/* GitHub Star */}
          <div className="hidden sm:block">
            <GithubStarButton />
          </div>

          {/* Mobile toggle */}
          <button
            className="md:hidden text-zinc-400 hover:text-white p-2 rounded-md hover:bg-white/[0.04] transition-colors"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* ── Mobile Menu ── */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-white/[0.06] bg-[#050507]/98 backdrop-blur-2xl overflow-hidden"
          >
            <nav className="px-6 py-6 flex flex-col gap-1">
              {TOP_NAV_LINKS.map((link) => {
                const isActive = pathname === link.href || (link.href !== "/" && pathname?.startsWith(link.href));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsMenuOpen(false)}
                    className={clsx(
                      "px-4 py-3 rounded-md text-sm font-medium transition-colors",
                      isActive
                        ? "text-accent bg-accent/[0.08]"
                        : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <div className="mt-4 pt-4 border-t border-white/[0.06] flex items-center justify-between px-4">
                <GithubStarButton showCount={false} />
                <span className="meta-text text-zinc-400">v1.2.0</span>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </header>
  );
}
