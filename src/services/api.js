import { auth } from "../firebase/firebaseConfig";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";
const ACTIVE_DEVICE_STORAGE_KEY = "laundry_active_device_id";

export const getStoredActiveDeviceId = () => {
  try {
    return localStorage.getItem(ACTIVE_DEVICE_STORAGE_KEY) || null;
  } catch {
    return null;
  }
};

export const setStoredActiveDeviceId = (deviceId) => {
  try {
    if (deviceId) {
      localStorage.setItem(ACTIVE_DEVICE_STORAGE_KEY, deviceId);
    } else {
      localStorage.removeItem(ACTIVE_DEVICE_STORAGE_KEY);
    }
  } catch {}
};

const apiFetch = async (path, options = {}) => {
  const token = auth.currentUser ? await auth.currentUser.getIdToken() : null;
  const activeDeviceId = getStoredActiveDeviceId();

  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (activeDeviceId) headers["x-device-id"] = activeDeviceId;

  const response = await fetch(`${BACKEND_URL}${path}`, {
    headers,
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || `Request failed with status ${response.status}`,
    );
  }

  return data;
};

export const registerUser = (userData) =>
  apiFetch("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(userData),
  });

export const getDeviceWeather = () => apiFetch("/api/device/weather");
export const getPlan = () => apiFetch("/api/plan");
export const generatePlan = () =>
  apiFetch("/api/plan/generate", { method: "POST" });
export const searchLocation = (query) =>
  apiFetch(`/api/device/location/search?q=${encodeURIComponent(query)}`);
export const updateDeviceLocation = (locationData) =>
  apiFetch("/api/device/location", {
    method: "PUT",
    body: JSON.stringify(locationData),
  });

export const getActiveSession = () => apiFetch("/api/session/active");
export const startSession = (sessionData) =>
  apiFetch("/api/session/start", {
    method: "POST",
    body: JSON.stringify(sessionData),
  });
export const deploySession = () =>
  apiFetch("/api/session/deploy", { method: "POST" });
export const retractSession = () =>
  apiFetch("/api/session/retract", { method: "POST" });
export const endSession = () =>
  apiFetch("/api/session/end", { method: "POST" });
export const clearObstruction = () =>
  apiFetch("/api/session/clear-obstruction", { method: "POST" });
export const createSchedule = (scheduleData) =>
  apiFetch("/api/schedule", {
    method: "POST",
    body: JSON.stringify(scheduleData),
  });
export const cancelSchedule = (scheduleId, sessionId) =>
  apiFetch("/api/schedule/cancel", {
    method: "POST",
    body: JSON.stringify({ scheduleId, sessionId }),
  });
export const updateSchedule = (scheduleId, scheduleData) =>
  apiFetch(`/api/schedule/${scheduleId}`, {
    method: "PUT",
    body: JSON.stringify(scheduleData),
  });

export const getSessionHistory = (limit = 10, lastSessionId = null) => {
  const query = `?limit=${limit}${lastSessionId ? `&lastSessionId=${lastSessionId}` : ""}`;
  return apiFetch(`/api/session/history${query}`);
};
export const getSessionLogs = (sessionId) =>
  apiFetch(`/api/activity-logs/session/${sessionId}`);
export const getSessionSnapshots = (sessionId) =>
  apiFetch(`/api/session/${sessionId}/snapshots`);
export const getDeviceLogs = (limit = 10) =>
  apiFetch(`/api/activity-logs?limit=${limit}`);

export const getDevice = () => apiFetch("/api/device");
export const getDeviceList = () => apiFetch("/api/device/list");
export const claimDevice = (deviceId) =>
  apiFetch("/api/device/claim", {
    method: "POST",
    body: JSON.stringify({ deviceId }),
  });
export const unlinkDevice = (deviceId = null) => {
  const query = deviceId ? `?deviceId=${encodeURIComponent(deviceId)}` : "";
  return apiFetch(`/api/device/unlink${query}`, { method: "DELETE" });
};
export const updateDeviceName = (name) =>
  apiFetch("/api/device/name", {
    method: "PUT",
    body: JSON.stringify({ name }),
  });
export const getDeviceMembers = () => apiFetch("/api/auth/members");
export const addDeviceMember = (memberData) =>
  apiFetch("/api/auth/member", {
    method: "POST",
    body: JSON.stringify(memberData),
  });
export const removeDeviceMember = (memberUserId) =>
  apiFetch(`/api/auth/member/${memberUserId}`, {
    method: "DELETE",
  });
export const updateProfile = (name) =>
  apiFetch("/api/auth/profile", {
    method: "PUT",
    body: JSON.stringify({ name }),
  });

export const getUserNotifications = () => apiFetch("/api/notifications");
export const markNotificationAsRead = (notificationId) =>
  apiFetch(`/api/notifications/${notificationId}/read`, { method: "PATCH" });
export const markAllNotificationsAsRead = () =>
  apiFetch("/api/notifications/read-all", { method: "PATCH" });
export const registerFcmToken = (token) =>
  apiFetch("/api/notifications/subscribe", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
export const unregisterFcmToken = (token) =>
  apiFetch("/api/notifications/unsubscribe", {
    method: "DELETE",
    body: JSON.stringify({ token }),
  });
