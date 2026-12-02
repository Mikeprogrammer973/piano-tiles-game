import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  defaultProfile,
  loadProfile,
  saveProfile,
  recordRound,
  type Profile,
  type Settings,
  type RoundRecord,
} from "./repository";

interface ProfileContextValue {
  profile: Profile;
  ready: boolean;
  storageError: boolean;
  updateSettings: (settings: Partial<Settings>) => void;
  toggleFavorite: (id: string) => void;
  finishRound: (record: RoundRecord) => void;
  resetProgress: () => void;
}
const ProfileContext = createContext<ProfileContextValue | null>(null);
export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState(defaultProfile);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const current = useRef(profile);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    let active = true;
    loadProfile()
      .then((p) => {
        if (active) {
          current.current = p;
          setProfile(p);
        }
      })
      .catch(() => active && setStorageError(true))
      .finally(() => active && setReady(true));
    return () => {
      active = false;
    };
  }, []);
  const update = useCallback((fn: (p: Profile) => Profile) => {
    const next = fn(current.current);
    current.current = next;
    setProfile(next);
    queue.current = queue.current
      .catch(() => undefined)
      .then(() => saveProfile(next))
      .then(() => setStorageError(false))
      .catch(() => setStorageError(true));
  }, []);
  const updateSettings = useCallback(
    (settings: Partial<Settings>) =>
      update((p) => ({ ...p, settings: { ...p.settings, ...settings } })),
    [update],
  );
  const toggleFavorite = useCallback(
    (id: string) =>
      update((p) => ({
        ...p,
        favorites: p.favorites.includes(id)
          ? p.favorites.filter((x) => x !== id)
          : [...p.favorites, id],
      })),
    [update],
  );
  const finishRound = useCallback(
    (record: RoundRecord) => update((p) => recordRound(p, record)),
    [update],
  );
  const resetProgress = useCallback(
    () => update((p) => ({ ...defaultProfile(), settings: p.settings })),
    [update],
  );
  return (
    <ProfileContext.Provider
      value={{
        profile,
        ready,
        storageError,
        updateSettings,
        toggleFavorite,
        finishRound,
        resetProgress,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}
export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("ProfileProvider is required");
  return context;
}
