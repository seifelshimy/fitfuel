// Mohamed Salim: shares the fitness profile and its daily targets across tabs.
// Edited by Seif Elshimy (Phase 2): loads the profile of the logged-in user.

import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { DailyTargets, FitnessProfile } from "@/models/fitness";
import {
  getFitnessProfile,
  saveFitnessProfile,
} from "@/services/profileService";
import { calculateDailyTargets } from "@/utils/fitnessCalculator";
import { useAuth } from "@/context/AuthContext";

interface FitnessProfileContextValue {
  profile: FitnessProfile | null;
  targets: DailyTargets | null;
  isLoading: boolean;
  error: string | null;
  updateProfile: (profile: FitnessProfile) => Promise<FitnessProfile>;
  reloadProfile: () => Promise<void>;
}

const FitnessProfileContext = createContext<FitnessProfileContextValue | null>(
  null,
);
export function FitnessProfileProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<FitnessProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reloadProfile = useCallback(async () => {
    if (!user) {
      // Guest: no profile until they log in.
      setProfile(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      setProfile(await getFitnessProfile(user.uid, user.displayName));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your fitness profile.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const updateProfile = useCallback(async (next: FitnessProfile) => {
    const saved = await saveFitnessProfile(next);
    setProfile(saved);
    return saved;
  }, []);

  useEffect(() => {
    void reloadProfile();
  }, [reloadProfile]);

  const targets = useMemo(
    () =>
      profile
        ? calculateDailyTargets(
            profile.weightKg,
            profile.heightCm,
            profile.age,
            profile.activityLevel,
            profile.goal,
          )
        : null,
    [profile],
  );

  const value = useMemo(
    () => ({
      profile,
      targets,
      isLoading,
      error,
      updateProfile,
      reloadProfile,
    }),
    [profile, targets, isLoading, error, updateProfile, reloadProfile],
  );

  return (
    <FitnessProfileContext.Provider value={value}>
      {children}
    </FitnessProfileContext.Provider>
  );
}

export function useFitnessProfile(): FitnessProfileContextValue {
  const context = useContext(FitnessProfileContext);
  if (!context) {
    throw new Error(
      "useFitnessProfile must be used inside FitnessProfileProvider.",
    );
  }
  return context;
}
