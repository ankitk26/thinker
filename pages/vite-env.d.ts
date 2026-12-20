/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Dev-only sign-in shortcut, set in the local .env. Never hardcoded in code. */
  readonly VITE_DEV_LOGIN_EMAIL?: string;
  readonly VITE_DEV_LOGIN_PASSWORD?: string;
}
