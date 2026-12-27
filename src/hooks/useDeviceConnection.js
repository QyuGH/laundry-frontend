import { useState, useEffect } from "react";

const STALE_THRESHOLD_MS = 30000;

function useDeviceConnection(rtdbStatus, hasDevice = true) {
  const [status, setStatus] = useState(hasDevice ? "checking" : "offline");

  useEffect(() => {
    if (!hasDevice) {
      setStatus("offline");
      return;
    }

    if (!rtdbStatus) {
      setStatus("checking");
      return;
    }

    const checkLiveness = () => {
      const isOnline = rtdbStatus.isOnline;
      const lastSeen = rtdbStatus.lastSeen;

      if (!isOnline || !lastSeen) {
        setStatus("offline");
        return;
      }

      const lastSeenMs =
        typeof lastSeen === "number" ? lastSeen : new Date(lastSeen).getTime();
      const elapsed = Date.now() - lastSeenMs;

      if (elapsed > STALE_THRESHOLD_MS) {
        setStatus("offline");
      } else {
        setStatus("online");
      }
    };

    checkLiveness();

    const interval = setInterval(checkLiveness, 5000);

    return () => clearInterval(interval);
  }, [rtdbStatus, hasDevice]);

  return status;
}

export default useDeviceConnection;
