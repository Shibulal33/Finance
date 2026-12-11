"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./shell.module.css";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/debts", label: "Debts" },
  { href: "/expenses", label: "Expenses" },
  { href: "/transactions", label: "History" },
];

export function NavMenu({ user }: { user: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={styles.menuButton}
        aria-expanded={open}
        aria-controls="app-menu"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Close" : "Menu"}
      </button>
      {open ? (
        <button type="button" className={styles.backdrop} aria-label="Close menu" onClick={() => setOpen(false)} />
      ) : null}
      <aside id="app-menu" className={styles.nav} hidden={!open}>
        <div className={styles.brand}>
          <span className="brand-mark">₹</span>
          <div>
            <strong>Ledger</strong>
            <small>Personal finance</small>
          </div>
        </div>
        <nav className={styles.links} aria-label="Primary">
          {links.map((link) => (
            <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className={styles.footer}>
          <div className={styles.user}>{user}</div>
          <ThemeToggle />
          <form action="/api/auth/logout" method="post">
            <button className="button-ghost" type="submit">Log out</button>
          </form>
        </div>
      </aside>
    </>
  );
}
