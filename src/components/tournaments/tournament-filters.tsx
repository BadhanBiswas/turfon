"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FORMAT_LABELS,
  TOURNAMENT_FORMATS,
} from "@/lib/validations/tournament";

export function TournamentFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [q, setQ] = useState(params.get("q") ?? "");
  const [location, setLocation] = useState(params.get("location") ?? "");

  const setParam = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router]
  );

  // Debounce the text inputs so we don't hit the DB on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("q") ?? "") !== q || (params.get("location") ?? "") !== location) {
        setParam({ q: q || null, location: location || null });
      }
    }, 400);
    return () => clearTimeout(t);
  }, [q, location, params, setParam]);

  const hasFilters = [...params.keys()].length > 0;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Input
        className="lg:col-span-2"
        placeholder="Search tournaments..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <Input
        className="lg:col-span-2"
        placeholder="Location"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
      />

      <Select
        value={params.get("format") ?? "all"}
        onValueChange={(v) => setParam({ format: v === "all" ? null : v })}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Format" />
        </SelectTrigger>
        <SelectContent position="popper" sideOffset={4} className="z-50 bg-white">
          <SelectItem value="all">All formats</SelectItem>
          {TOURNAMENT_FORMATS.map((f) => (
            <SelectItem key={f} value={f}>
              {FORMAT_LABELS[f]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={params.get("status") ?? "all"}
        onValueChange={(v) => setParam({ status: v === "all" ? null : v })}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Registration" />
        </SelectTrigger>
        <SelectContent position="popper" sideOffset={4} className="z-50 bg-white">
          <SelectItem value="all">Any status</SelectItem>
          <SelectItem value="OPEN">Open</SelectItem>
          <SelectItem value="UPCOMING">Opens soon</SelectItem>
          <SelectItem value="CLOSED">Closed</SelectItem>
        </SelectContent>
      </Select>

      <Input
        type="date"
        aria-label="Starts from"
        value={params.get("from") ?? ""}
        onChange={(e) => setParam({ from: e.target.value || null })}
      />
      <Input
        type="date"
        aria-label="Starts until"
        value={params.get("to") ?? ""}
        onChange={(e) => setParam({ to: e.target.value || null })}
      />

      {hasFilters && (
        <Button
          variant="ghost"
          className="sm:col-span-2 lg:col-span-4 lg:justify-self-start"
          onClick={() => {
            setQ("");
            setLocation("");
            router.replace(pathname, { scroll: false });
          }}
        >
          Clear filters
        </Button>
      )}
    </div>
  );
}