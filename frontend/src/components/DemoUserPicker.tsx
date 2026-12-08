"use client";

import { useEffect, useState } from "react";
import { apiGet, DEMO_USER_KEY } from "@/lib/api";

type DemoUser = { id: string; name: string; email: string };

// Stand-in for login: choose who you are acting as (captain, organizer, admin).
export default function DemoUserPicker({ onChange }: { onChange?: (id: string) => void }) {
  const [users, setUsers] = useState<DemoUser[]>([]);
  const [value, setValue] = useState("");

  useEffect(() => {
    apiGet<DemoUser[]>("/api/v1/demo-users")
      .then((list) => {
        setUsers(list);
        const saved = window.localStorage.getItem(DEMO_USER_KEY);
        const initial = list.find((u) => u.id === saved)?.id ?? list[0]?.id ?? "";
        if (initial) window.localStorage.setItem(DEMO_USER_KEY, initial);
        setValue(initial);
        onChange?.(initial);
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <label className="flex items-center gap-2 text-sm text-neutral-700">
      Acting as
      <select
        className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm"
        value={value}
        onChange={(e) => {
          window.localStorage.setItem(DEMO_USER_KEY, e.target.value);
          setValue(e.target.value);
          onChange?.(e.target.value);
        }}
      >
        {users.map((u) => (
          <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
        ))}
      </select>
    </label>
  );
}
