// Mohamed Salim: fitness profile persistence (AsyncStorage + Cloud Firestore).
// Edited by Seif Elshimy (Phase 2): the profile now belongs to the logged-in user.
// Saved on the phone per account and in Firestore at fitnessProfiles/{uid} with the
// Firebase SDK (the old REST sync is refused by the security rules). A new user starts
// with their own name instead of the hard-coded "Mohamed Salim". Only loading and
// saving changed; the profile fields are Mohamed's.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { FitnessProfile } from "@/models/fitness";
import { getDb } from "./firebase";

const profileKey = (uid: string) => `@fitfuel_fitness_profile_v1:${uid}`;

/** A new user's starting profile, with their own name. */
export function defaultProfile(uid: string, name: string): FitnessProfile {
  return {
    userId: uid,
    fullName: name,
    age: 21,
    weightKg: 78,
    heightCm: 178,
    goal: "muscle_gain",
    activityLevel: "active",
    dietaryRestrictions: [],
    updatedAt: new Date(0).toISOString(),
  };
}

export async function getFitnessProfile(
  uid: string,
  name: string,
): Promise<FitnessProfile> {
  let raw: string | null;
  try {
    raw = await AsyncStorage.getItem(profileKey(uid));
  } catch {
    throw new Error("Unable to read your fitness profile from this device.");
  }
  if (raw) return JSON.parse(raw) as FitnessProfile;

  try {
    const snap = await getDoc(doc(getDb(), "fitnessProfiles", uid));
    if (snap.exists()) return snap.data() as FitnessProfile;
  } catch {
    // Offline or Firestore unavailable: start from the default profile.
  }
  return defaultProfile(uid, name);
}

export async function saveFitnessProfile(
  profile: FitnessProfile,
): Promise<FitnessProfile> {
  const saved: FitnessProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  try {
    await AsyncStorage.setItem(profileKey(saved.userId), JSON.stringify(saved));
  } catch {
    throw new Error("Unable to save your fitness profile on this device.");
  }
  try {
    await setDoc(doc(getDb(), "fitnessProfiles", saved.userId), saved);
  } catch {
    // Offline: the phone copy is kept and is sent again on the next save.
  }
  return saved;
}
