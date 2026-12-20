import { Link, useRouter } from "@void/react";
import { auth } from "void/client";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

type NavItem = { href: "/" | "/history" | "/manage"; label: string };

const ITEMS: Array<NavItem> = [
  { href: "/", label: "Today" },
  { href: "/history", label: "History" },
  { href: "/manage", label: "Manage" },
];

export function Nav({ userName, children }: { userName?: string; children?: ReactNode }) {
  const router = useRouter();

  async function signOut() {
    await auth.signOut();
    await router.visit("/login");
  }

  return (
    <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-3xl items-center gap-2 px-4 py-3">
        <Link href="/" reloadDocument className="font-heading text-base font-bold">
          Thinker<span className="text-primary">.</span>
        </Link>
        <nav className="flex flex-1 items-center gap-1" aria-label="Main">
          {ITEMS.map((item) => (
            <Button
              key={item.href}
              render={<Link href={item.href} activeMatch="prefix" />}
              variant="ghost"
              size="sm"
              className="data-[void-active]:bg-muted data-[void-active]:text-foreground"
            >
              {item.label}
            </Button>
          ))}
        </nav>
        {userName && (
          <div className="flex items-center gap-2">
            <span
              className="hidden max-w-32 truncate text-xs text-muted-foreground sm:inline"
              title={userName}
            >
              {userName}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                void signOut();
              }}
            >
              Sign out
            </Button>
          </div>
        )}
      </div>
      {children}
    </header>
  );
}
