"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export interface AuthUser {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  roles?: Array<{ role: { key: string } }>;
}

interface TurfonNavbarProps {
  activeTab: "turfs" | "bookings" | "payments" | "maps";
  badgeText?: string;
  rightAction?: React.ReactNode;
  onUserLoaded?: (user: AuthUser | null) => void;
}

function getInitials(name?: string | null, email?: string) {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function TurfonNavbar({
  activeTab,
  badgeText = "Dhaka, Bangladesh",
  rightAction,
  onUserLoaded,
}: TurfonNavbarProps) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    async function fetchMe() {
      try {
        const res = await fetch(`${API_URL}/api/v1/auth/me`, {
          credentials: "include",
        });
        if (!res.ok) {
          if (active) {
            setUser(null);
            onUserLoaded?.(null);
          }
          return;
        }
        const data = await res.json();
        if (active && data?.success && data?.user) {
          setUser(data.user);
          onUserLoaded?.(data.user);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoadingAuth(false);
      }
    }
    fetchMe();
    return () => {
      active = false;
    };
  }, [onUserLoaded]);

  const handleLogout = async () => {
    try {
      await fetch(`${API_URL}/api/v1/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setUser(null);
      router.push("/login");
    }
  };

  const navLinkClass = (tab: TurfonNavbarProps["activeTab"]) =>
    activeTab === tab
      ? "bg-black text-white px-4 py-1.5 rounded-full font-semibold"
      : "text-gray-600 hover:text-black px-3.5 py-1.5 rounded-full transition";

  const isAdmin = user?.roles?.some((r) => r.role.key === "ADMIN");

  return (
    <header className="max-w-7xl mx-auto px-6 py-4">
      <div className="bg-white/95 backdrop-blur-md border border-gray-200/80 rounded-full px-5 py-2.5 flex items-center justify-between shadow-sm">
        {/* Left: Brand + Context Pill */}
        <div className="flex items-center space-x-3">
          <Link
            href="/"
            className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-white font-black text-sm"
          >
            T
          </Link>
          <span className="hidden sm:inline-block text-xs font-semibold bg-gray-50 border border-gray-200/90 rounded-full px-3.5 py-1.5 text-gray-700">
            {badgeText}
          </span>
        </div>

        {/* Center: Navigation Links */}
        <nav className="hidden md:flex items-center space-x-1 text-xs font-medium">
          <Link href="/turfs" className={navLinkClass("turfs")}>
            Find Turfs
          </Link>
          <Link href="/bookings" className={navLinkClass("bookings")}>
            Bookings &amp; Schedule
          </Link>
          <Link href="/payments" className={navLinkClass("payments")}>
            Payments
          </Link>
          <Link href="/maps" className={navLinkClass("maps")}>
            Maps &amp; Directions
          </Link>
        </nav>

        {/* Right: Optional CTA + Logged-in User */}
        <div className="flex items-center space-x-3">
          {rightAction}

          <div className="flex items-center space-x-2 pl-2 border-l border-gray-200">
            {loadingAuth ? (
              <span className="text-[11px] text-gray-400 px-2">...</span>
            ) : user ? (
              <>
                <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center text-[11px] font-bold">
                  {getInitials(user.name, user.email)}
                </div>
                <div className="hidden lg:block text-left leading-tight">
                  <p className="text-xs font-bold text-gray-900">
                    {user.name || user.email}
                  </p>
                  <p className="text-[10px] text-gray-400">
                    {isAdmin ? "Admin Account" : "Player Account"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-[11px] font-semibold text-gray-500 hover:text-red-600 px-2 py-1 rounded-full transition"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  href="/login"
                  className="text-xs font-bold text-gray-700 hover:text-black px-3 py-1.5 rounded-full border border-gray-200"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="text-xs font-bold bg-black text-white px-3.5 py-1.5 rounded-full hover:bg-gray-800"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}