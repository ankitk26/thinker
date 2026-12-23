import type { ReactNode } from "react";
import { useShared } from "@void/react";
import { Nav } from "../src/components/nav";
import { AppOverlays } from "../src/components/app-overlays";
import "./style.css";

/** Root layout: the shared chrome every page renders inside. */
export default function Layout({ children }: { children: ReactNode }) {
  const user = useShared().auth?.user ?? null;

  return (
    <div className="min-h-svh bg-background text-foreground">
      <AppOverlays />
      {user && <Nav userName={user.name} userEmail={user.email} />}
      {children}
    </div>
  );
}
