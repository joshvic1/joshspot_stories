"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight, BookOpen, ChevronRight, CircleHelp, ClipboardCheck,
  FileText, LayoutGrid, LogOut, Menu, Newspaper, NotebookPen, PenLine, X,
} from "lucide-react";
import "../app/admin/styles/adminSidebar.css";

const navigation = [
  { label: "Overview", href: "/admin", icon: LayoutGrid },
  { label: "Create story", href: "/admin/create", icon: PenLine },
  { label: "Headline cards", href: "/admin/headline-cards", icon: Newspaper },
  { label: "Manage stories", href: "/admin/manage", icon: BookOpen },
  { label: "Blog posts", href: "/admin/blog", icon: FileText },
  { label: "Daily questions", href: "/admin/questions", icon: CircleHelp },
  { label: "Review queue", href: "/review", icon: ClipboardCheck },
];

function Brand() {
  return (
    <Link href="/admin" className="admin-brand">
      <span className="admin-brand-mark"><NotebookPen size={21} /></span>
      <span><strong>Joshspot</strong><small>Editorial workspace</small></span>
    </Link>
  );
}

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const drawer = useRef(null);
  const closeButton = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const current = navigation.find((item) => item.href === pathname) || navigation[0];

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 781px)");
    const closeOnDesktop = () => { if (desktop.matches) setMenuOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    const dialog = drawer.current;
    if (!dialog) return;
    if (menuOpen && !dialog.open) {
      dialog.showModal();
      closeButton.current?.focus();
    } else if (!menuOpen && dialog.open) {
      dialog.close();
    }
  }, [menuOpen, pathname]);

  async function signOut() {
    setSignOutError(false);
    try {
      const response = await fetch("/api/admin-session", { method: "DELETE" });
      if (!response.ok) throw new Error("Sign-out failed");
      window.location.replace("/admin/login");
    } catch {
      setSignOutError(true);
    }
  }

  function sidebar() {
    return (
      <>
        <Brand />
        <div className="admin-nav-group">
          <p className="admin-nav-label">Workspace</p>
          <nav aria-label="Admin navigation">
            {navigation.map(({ label, href, icon: Icon }) => (
              <Link key={href} href={href} onClick={() => setMenuOpen(false)}
                className="admin-nav-item" aria-current={current.href === href ? "page" : undefined}>
                <Icon size={18} strokeWidth={1.8} />
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="admin-nav-footer">
          <Link href="/" className="admin-nav-item"><ArrowUpRight size={18} /> View website</Link>
          <button type="button" onClick={signOut} className="admin-nav-item"><LogOut size={18} /> Sign out</button>
          {signOutError && <p role="alert" className="px-2 text-xs text-red-800">Could not sign out. Try again.</p>}
        </div>
      </>
    );
  }

  if (pathname === "/admin/login") {
    return <div className="admin-login-shell">{children}</div>;
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">{sidebar()}</aside>
      <dialog ref={drawer} className="admin-drawer" aria-label="Admin menu"
        onClose={() => setMenuOpen(false)} onClick={(event) => {
          if (event.target === event.currentTarget) setMenuOpen(false);
        }}>
        <div className="admin-drawer-content">
          <button ref={closeButton} type="button" className="admin-icon-button admin-drawer-close"
            aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={20} /></button>
          {sidebar()}
        </div>
      </dialog>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <button type="button" className="admin-icon-button admin-menu-button"
            aria-label="Open menu" onClick={() => setMenuOpen(true)}><Menu size={21} /></button>
          <nav className="admin-breadcrumb" aria-label="Breadcrumb">
            <Link href="/admin">Workspace</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{current.label}</span>
          </nav>
          <div className="admin-account"><span aria-hidden="true">J</span><strong>Admin</strong></div>
        </header>
        <main className="admin-main">{children}</main>
      </div>
    </div>
  );
}
