import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import {
  onAuthStateChanged,
  setPersistence,
  browserSessionPersistence,
  signOut,
} from "firebase/auth";
import { auth } from "../firebase/firebaseConfig";
import {
  getDeviceList,
  getStoredActiveDeviceId,
  setStoredActiveDeviceId,
} from "../services/api";

const AuthContext = createContext(null);

const INACTIVITY_LIMIT_MS = 30 * 60 * 1000;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [claims, setClaims] = useState(null);
  const [devices, setDevices] = useState([]);
  const [activeDeviceId, setActiveDeviceId] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const refreshDevices = useCallback(async (fallbackClaimDeviceId = null) => {
    try {
      const response = await getDeviceList();
      const list = response?.devices || [];
      setDevices(list);

      const stored = getStoredActiveDeviceId();
      const validStored = list.find((d) => d.id === stored)?.id;
      const nextId =
        validStored || list[0]?.id || fallbackClaimDeviceId || null;

      setStoredActiveDeviceId(nextId);
      setActiveDeviceId(nextId);
    } catch {
      const fallback = fallbackClaimDeviceId || null;
      setDevices([]);
      setStoredActiveDeviceId(fallback);
      setActiveDeviceId(fallback);
    }
  }, []);

  const switchDevice = useCallback(
    (deviceId) => {
      if (!deviceId) return;
      const exists = devices.some((d) => d.id === deviceId);
      if (!exists) return;
      setStoredActiveDeviceId(deviceId);
      setActiveDeviceId(deviceId);
    },
    [devices],
  );

  useEffect(() => {
    setPersistence(auth, browserSessionPersistence).catch(() => {});
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        const tokenResult = await firebaseUser.getIdTokenResult();
        setClaims(tokenResult.claims);
        await refreshDevices(tokenResult.claims?.deviceId || null);
      } else {
        setUser(null);
        setClaims(null);
        setDevices([]);
        setStoredActiveDeviceId(null);
        setActiveDeviceId(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, [refreshDevices]);

  useEffect(() => {
    if (!user) return;

    let timeoutId;

    const logoutUser = async () => {
      try {
        await signOut(auth);
      } catch {}
    };

    const resetTimer = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(logoutUser, INACTIVITY_LIMIT_MS);
    };

    const events = ["mousemove", "keydown", "click", "scroll"];
    events.forEach((event) => {
      window.addEventListener(event, resetTimer);
    });

    resetTimer();

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      events.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [user]);

  const activeDevice = devices.find((d) => d.id === activeDeviceId) || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        claims,
        devices,
        activeDeviceId,
        activeDevice,
        switchDevice,
        refreshDevices,
        authLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
