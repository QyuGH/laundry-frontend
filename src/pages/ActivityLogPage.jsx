import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import {
  getSessionHistory,
  getSessionLogs,
  getSessionSnapshots,
} from "../services/api";
import SessionList from "../components/activity/SessionList";
import SessionDetailView from "../components/activity/SessionDetailView";

function ActivityLogPage() {
  const { activeDeviceId } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [lastSessionId, setLastSessionId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [selectedSessionLogs, setSelectedSessionLogs] = useState([]);
  const [selectedSessionSnapshots, setSelectedSessionSnapshots] =
    useState(null);
  const [isLogsLoading, setIsLogsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchHistory = useCallback(
    async (isLoadMore = false) => {
      if (!activeDeviceId) {
        setSessions([]);
        setLastSessionId(null);
        setHasMore(false);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        const cursor = isLoadMore ? lastSessionId : null;
        const response = await getSessionHistory(5, cursor);
        if (response && response.sessions) {
          setSessions((prev) =>
            isLoadMore ? [...prev, ...response.sessions] : response.sessions,
          );
          setLastSessionId(response.lastSessionId);
          setHasMore(
            response.sessions.length === 5 && response.lastSessionId !== null,
          );
        }
      } catch (err) {
        setError(err.message || "Failed to load session history.");
      } finally {
        setIsLoading(false);
      }
    },
    [activeDeviceId, lastSessionId],
  );

  useEffect(() => {
    setSelectedSession(null);
    setSelectedSessionLogs([]);
    setSelectedSessionSnapshots(null);
    fetchHistory(false);
  }, [activeDeviceId]);

  const handleSelectSession = async (session) => {
    setSelectedSession(session);
    setIsLogsLoading(true);
    setError(null);
    try {
      const [logsRes, snapRes] = await Promise.all([
        getSessionLogs(session.id),
        getSessionSnapshots(session.id),
      ]);

      if (logsRes && logsRes.logs) {
        setSelectedSessionLogs(logsRes.logs);
      }
      if (snapRes && snapRes.summary) {
        setSelectedSessionSnapshots(snapRes.summary);
      } else {
        setSelectedSessionSnapshots(null);
      }
    } catch (err) {
      setError(err.message || "Failed to load session details.");
    } finally {
      setIsLogsLoading(false);
    }
  };

  const handleBackToList = () => {
    setSelectedSession(null);
    setSelectedSessionLogs([]);
    setSelectedSessionSnapshots(null);
  };

  if (selectedSession) {
    return (
      <SessionDetailView
        session={selectedSession}
        logs={selectedSessionLogs}
        snapshots={selectedSessionSnapshots}
        isLoading={isLogsLoading}
        error={error}
        onBack={handleBackToList}
      />
    );
  }

  return (
    <SessionList
      sessions={sessions}
      isLoading={isLoading}
      hasMore={hasMore}
      error={error}
      onSelectSession={handleSelectSession}
      onLoadMore={() => fetchHistory(true)}
    />
  );
}

export default ActivityLogPage;
