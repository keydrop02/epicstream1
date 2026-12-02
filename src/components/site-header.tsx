"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, House, Menu, MessageSquare, Search, X } from "lucide-react";
import { SearchDialog } from "@/components/search-dialog";
import { FeedbackDialog } from "@/components/feedback-dialog";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/schedule", label: "Schedule" },
  { href: "/multiview", label: "Multi Stream" },
];

function refreshNavigate(e: ReactMouseEvent<HTMLAnchorElement>, href: string) {
  e.preventDefault();
  window.location.assign(href);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeFeedback = useCallback(() => setFeedbackOpen(false), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [menuOpen]);

  const openSearch = useCallback(() => {
    setMenuOpen(false);
    setSearchOpen(true);
  }, []);

  const openFeedback = useCallback(() => {
    setMenuOpen(false);
    setFeedbackOpen(true);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-50 w-full px-3 pt-2 sm:px-4 lg:px-6">
        <div className="mx-auto w-full max-w-3xl rounded-full border border-white/10 bg-background/45 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl backdrop-saturate-150 md:w-fit md:max-w-[calc(100%-1.5rem)]">
          <div className="flex h-14 w-full items-center gap-4 px-4 sm:h-12 sm:gap-5 sm:px-5">
            <Link
              href="/"
              onClick={(e) => refreshNavigate(e, "/")}
              className="group flex shrink-0 items-center"
            >
              <span className="bg-gradient-to-r from-white to-primary bg-clip-text font-display text-xl font-semibold tracking-tight text-transparent sm:text-xl">
                EpicStream
              </span>
            </Link>

            <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={(e) => refreshNavigate(e, item.href)}
                  className={cn(
                    "text-sm transition-colors hover:text-foreground",
                    pathname === item.href ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {item.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={openFeedback}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Feedback
              </button>
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-1 md:-mr-2">
              <div className="hidden h-5 w-px bg-white/15 md:block" aria-hidden />
              <button
                type="button"
                onClick={openSearch}
                aria-label="Search"
                className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
              >
                <Search className="h-4 w-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Menu"
                className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground md:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div
        className={cn(
          "fixed inset-0 z-[60] md:hidden",
          menuOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
        aria-hidden={!menuOpen}
      >
        <div
          onClick={closeMenu}
          className={cn(
            "absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-200",
            menuOpen ? "opacity-100" : "opacity-0",
          )}
        />
        <aside
          aria-label="Mobile menu"
          className={cn(
            "absolute right-0 top-0 flex h-full w-[82%] max-w-[min(20rem,85vw)] flex-col border-l border-border bg-popover shadow-2xl shadow-black/60 transition-transform duration-200 ease-out",
            menuOpen ? "translate-x-0" : "translate-x-full",
          )}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-border px-5 pb-4 pt-[max(14px,env(safe-area-inset-top))]">
            <span className="text-sm font-semibold text-muted-foreground">Menu</span>
            <button
              type="button"
              onClick={closeMenu}
              aria-label="Close menu"
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-8">
            <nav className="mt-2 flex flex-col" aria-label="Mobile">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    refreshNavigate(e, item.href);
                    setMenuOpen(false);
                  }}
                  className={cn(
                    "border-b border-border py-4 text-base font-medium",
                    pathname === item.href ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {item.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={openFeedback}
                className="flex items-center gap-2 border-b border-border py-4 text-left text-base font-medium text-muted-foreground"
              >
                <MessageSquare className="h-4 w-4" />
                Feedback
              </button>
            </nav>
          </div>
        </aside>
      </div>

      {searchOpen && <SearchDialog onClose={closeSearch} />}
      {feedbackOpen && <FeedbackDialog onClose={closeFeedback} />}
    </>
  );
}
