import { Link, useRouter } from "@void/react";
import { auth } from "void/client";
import { Moon, SignOut, Sun } from "@phosphor-icons/react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { toggleTheme, useTheme } from "../lib/theme";

export function Nav({ userName, userEmail }: { userName: string; userEmail: string }) {
  const router = useRouter();
  const initial = userName.trim().charAt(0).toUpperCase() || "?";
  const theme = useTheme();
  const dark = theme === "dark";

  async function signOut() {
    await auth.signOut();
    await router.visit("/login");
  }

  return (
    <header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-1.5 px-4 py-3 sm:gap-2">
        <Link
          href="/"
          prefetch="hover"
          className="font-heading text-xl font-extrabold tracking-tight transition-transform duration-150 hover:-rotate-2 sm:text-2xl"
        >
          Thinker
        </Link>
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <Button
            render={<Link href="/discover" activeMatch="prefix" prefetch="hover" />}
            variant="ghost"
            size="sm"
            className="px-3 data-[void-active]:bg-primary data-[void-active]:text-primary-foreground sm:px-3.5"
          >
            Discover
          </Button>
          <Button
            render={<Link href="/stats" activeMatch="prefix" prefetch="hover" />}
            variant="ghost"
            size="sm"
            className="px-3 data-[void-active]:bg-primary data-[void-active]:text-primary-foreground sm:px-3.5"
          >
            Stats
          </Button>
          <Button
            render={<Link href="/manage" activeMatch="prefix" prefetch="hover" />}
            variant="ghost"
            size="sm"
            className="px-3 data-[void-active]:bg-primary data-[void-active]:text-primary-foreground sm:px-3.5"
          >
            Manage
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label={`Account menu for ${userName}`}
                  title={userName}
                />
              }
            >
              <Avatar className="size-8">
                <AvatarFallback className="bg-primary font-heading font-bold text-primary-foreground">
                  {initial}
                </AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="w-56">
              <div className="flex min-w-0 flex-col gap-0.5 px-2 py-1.5">
                <span className="truncate text-sm font-semibold">{userName}</span>
                <span className="truncate text-xs text-muted-foreground">{userEmail}</span>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => {
                  toggleTheme();
                }}
              >
                {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
                {dark ? "Light mode" : "Dark mode"}
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive data-highlighted:bg-tint-destructive-soft data-highlighted:text-destructive"
                onSelect={() => {
                  void signOut();
                }}
              >
                <SignOut aria-hidden="true" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
