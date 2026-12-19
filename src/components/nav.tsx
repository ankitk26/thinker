import { Link, useRouter } from "@void/react";
import { auth } from "void/client";
import type { ReactNode } from "react";
import { Sprout } from "./sprout";

type NavItem = { href: "/" | "/history" | "/manage"; label: string };

const ITEMS: Array<NavItem> = [
  { href: "/", label: "Today" },
  { href: "/history", label: "History" },
  { href: "/manage", label: "Manage" },
];

function NavLink({ item }: { item: NavItem }) {
  return (
    <Link href={item.href} className="nav-link" activeMatch="prefix">
      {item.label}
    </Link>
  );
}

export function Nav({ userName, children }: { userName?: string; children?: ReactNode }) {
  const router = useRouter();

  async function signOut() {
    await auth.signOut();
    await router.visit("/login");
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="brand" reloadDocument>
          <Sprout className="brand-mark" />
          Thinker
        </Link>
        <nav className="nav-tabs" aria-label="Main">
          {ITEMS.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </nav>
        <div className="topbar-user">
          {userName ? (
            <>
              <span className="user-chip" title={userName}>
                {userName}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() => {
                  void signOut();
                }}
              >
                Sign out
              </button>
            </>
          ) : null}
        </div>
      </div>
      {children}
    </header>
  );
}
