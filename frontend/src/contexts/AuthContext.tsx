
"use client";

import {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback,
    useMemo,
    type ReactNode,
} from "react";

import { authGet, authSend } from "@/lib/api";

interface AuthUser {
    id: string;
    name: string;
    email: string;
    phone: string | null;
}

interface MeResponse {
    success: boolean;
    user: AuthUser;
}

interface AuthContextType {
    user: AuthUser | null;
    loading: boolean;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);

    const refreshUser = useCallback(async () => {
        try {
            const response = await authGet<MeResponse>(
                "/api/v1/auth/me"
            );

            setUser(response.user);
        } catch {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshUser();
    }, [refreshUser]);

    const logout = async () => {
        try {
            await authSend("/api/v1/auth/logout");
        } finally {
            setUser(null);
        }
    };

    const value = useMemo(
        () => ({
            user,
            loading,
            logout,
            refreshUser,
        }),
        [user, loading, refreshUser]
    );

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
}
