"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { initialData } from "@/lib/store/initial-data";
import type { Data, Person, Role } from "@/lib/store/types";

const DATA_KEY = "ai-foundry-prototype-data-v1";
const ME_KEY = "ai-foundry-viewing-as";

export type Me = { person: Person; role: Role };

type StoreValue = {
  ready: boolean; 
  data: Data;
  me: Me | null;
  setMe: (personId: string | null) => void;
  run: <R extends { data: Data }>(action: (data: Data) => R) => R;
  reset: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

function load(): Data {
  try {
    const saved = window.localStorage.getItem(DATA_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Data;
      if (parsed.version === 1) return parsed;
    }
  } catch {
    // Storage blocked or damaged: start again from the test data
  }
  return initialData();
}

function save(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // The app still works for this visit without saving
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Data>(() => initialData());
  const [meId, setMeId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const dataRef = useRef(data);

  useEffect(() => {
    const loaded = load();
    dataRef.current = loaded;
    setData(loaded);
    try {
      setMeId(window.localStorage.getItem(ME_KEY));
    } catch {}
    setReady(true);
  }, []);

  const run = useCallback(<R extends { data: Data }>(action: (d: Data) => R): R => {
    const result = action(dataRef.current);
    dataRef.current = result.data;
    setData(result.data);
    save(DATA_KEY, JSON.stringify(result.data));
    return result;
  }, []);

  const setMe = useCallback((personId: string | null) => {
    setMeId(personId);
    save(ME_KEY, personId);
  }, []);

  const reset = useCallback(() => {
    const fresh = initialData();
    dataRef.current = fresh;
    setData(fresh);
    save(DATA_KEY, null);
  }, []);

  const me = useMemo<Me | null>(() => {
    const person = data.people.find((p) => p.id === meId);
    return person ? { person, role: data.roles[person.id] ?? "requester" } : null;
  }, [data, meId]);

  const value = useMemo(() => ({ ready, data, me, setMe, run, reset }), [ready, data, me, setMe, run, reset]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside <StoreProvider>");
  return store;
}

export const ROLE_NAMES: Record<Role, string> = {
  requester: "Requester",
  dpm: "Digital Project Manager",
  triage: "Triage panel",
  engineer: "AI Foundry Engineer",
  governance: "Governance · read only",
};

export const HOME: Record<Role, string> = {
  requester: "/my-requests",
  dpm: "/pipeline",
  triage: "/triage",
  engineer: "/my-work",
  governance: "/governance",
};
