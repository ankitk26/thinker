import { Link, useRouter } from "@void/react";
import { auth } from "void/client";
import { SignOut } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

export function Nav({ userName }: { userName: string }) {
  const router = useRouter();

  async function signOut() {
    await auth.signOut();
    await router.visit("/login");
  }

  return (
    <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-1.5 px-4 py-3 sm:gap-2">
        <Link href="/" prefetch="hover" className="font-heading text-sm font-bold sm:text-base">
          Thinker<span className="text-primary">.</span>
        </Link>
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <Button
            render={<Link href="/discover" activeMatch="prefix" prefetch="hover" />}
            variant="ghost"
            size="sm"
            className="px-2 data-[void-active]:bg-muted data-[void-active]:text-foreground sm:px-2.5"
          >
            Discover
          </Button>
          <Button
            render={<Link href="/stats" activeMatch="prefix" prefetch="hover" />}
            variant="ghost"
            size="sm"
            className="px-2 data-[void-active]:bg-muted data-[void-active]:text-foreground sm:px-2.5"
          >
            Stats
          </Button>
          <Button
            render={<Link href="/manage" activeMatch="prefix" prefetch="hover" />}
            variant="ghost"
            size="sm"
            className="px-2 data-[void-active]:bg-muted data-[void-active]:text-foreground sm:px-2.5"
          >
            Manage
          </Button>
          <span
            className="hidden max-w-32 truncate text-xs text-muted-foreground sm:inline"
            title={userName}
          >
            {userName}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="px-2 sm:px-2.5"
            aria-label="Sign out"
            title="Sign out"
            onClick={() => {
              void signOut();
            }}
          >
            <SignOut className="size-4 sm:hidden" aria-hidden="true" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
