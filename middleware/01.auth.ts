import { defineMiddleware } from "void";
import type { AuthUser } from "void/auth";
import { getUser } from "void/auth";

declare module "void" {
  interface CloudContextVariables {
    shared: { auth: { user: AuthUser | null } };
  }
}

// Supplies the signed-in user to pages/layout.tsx on page requests only;
// API routes and loaders look up their own session through requireAuth.
export default defineMiddleware(async (c, next) => {
  if (c.isPageRequest()) {
    c.set("shared", { auth: { user: getUser() } });
  }

  await next();
});
