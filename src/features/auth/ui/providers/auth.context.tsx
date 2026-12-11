"use client";

import { createContext } from "react";
import type { AuthSession } from "../../domain/auth.schema";

export type AuthContextValue = {
	/** Resolves with the session; read it with useAuth() inside <Suspense>. */
	sessionPromise: Promise<AuthSession>;
	/** Asks for confirmation, then signs out and returns to /login. */
	handleLogout: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
