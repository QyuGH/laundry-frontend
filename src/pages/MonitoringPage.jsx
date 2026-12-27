import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import useRtdbListener from "../hooks/useRtdbListener";
import useDeviceConnection from "../hooks/useDeviceConnection";
import MonitoringMetricsGrid from "../components/monitoring/MonitoringMetricsGrid";
import ControlPanel from "../components/monitoring/ControlPanel";
import DryingEstimate from "../components/monitoring/DryingEstimate";
import SchedulerSection from "../components/monitoring/SchedulerSection";
import ErrorModal from "../components/common/ErrorModal";
import {
  getActiveSession,
  startSession,
  deploySession,
  retractSession,
  endSession,
  clearObstruction,
  createSchedule,
  updateSchedule,
  cancelSchedule,
} from "../services/api";

function MonitoringPage() {
  const { activeDeviceId, activeDevice, devices, switchDevice } = useAuth();
  const deviceId = activeDeviceId;

  const [session, setSession] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);

  const { data: rtdbStatus, isLoading: isStatusLoading } = useRtdbListener(
    deviceId ? `devices/${deviceId}/status` : null,
  );

  const { data: sensors, isLoading: isSensorsLoading } = useRtdbListener(
    deviceId ? `devices/${deviceId}/sensors` : null,
  );

  const { data: progressData, isLoading: isProgressLoading } = useRtdbListener(
    deviceId ? `devices/${deviceId}/dryingProgress` : null,
  );

  const deviceConnection = useDeviceConnection(rtdbStatus, Boolean(deviceId));

  const fetchSessionData = useCallback(async () => {
    if (!deviceId) {
      setSession(null);
      setSchedule(null);
      setIsSessionLoading(false);
      return;
    }
    setIsSessionLoading(true);
    try {
      const response = await getActiveSession();
      if (response && response.session) {
        setSession(response.session);
        setSchedule(response.session.schedule || null);
      } else {
        setSession(null);
        setSchedule(null);
      }
    } catch {
      setSession(null);
      setSchedule(null);
    } finally {
      setIsSessionLoading(false);
    }
  }, [deviceId]);

  useEffect(() => {
    fetchSessionData();
  }, [fetchSessionData]);

  useEffect(() => {
    if (rtdbStatus?.sessionUpdateTrigger) {
      fetchSessionData();
    }
  }, [
    rtdbStatus?.sessionUpdateTrigger,
    rtdbStatus?.sessionStatus,
    fetchSessionData,
  ]);

  const handleStartSession = async (sessionData) => {
    try {
      const res = await startSession(sessionData);
      await fetchSessionData();
      return res;
    } catch (err) {
      setErrorMessage(err.message || "Failed to start drying session.");
      throw err;
    }
  };

  const handleDeploy = async () => {
    try {
      const res = await deploySession();
      await fetchSessionData();
      return res;
    } catch (err) {
      setErrorMessage(err.message || "Failed to deploy clothesline.");
      throw err;
    }
  };

  const handleRetract = async () => {
    try {
      const res = await retractSession();
      await fetchSessionData();
      return res;
    } catch (err) {
      setErrorMessage(err.message || "Failed to retract clothesline.");
      throw err;
    }
  };

  const handleEndSession = async () => {
    try {
      const res = await endSession();
      await fetchSessionData();
      return res;
    } catch (err) {
      setErrorMessage(err.message || "Failed to end drying session.");
      throw err;
    }
  };

  const handleClearObstruction = async () => {
    try {
      const res = await clearObstruction();
      await fetchSessionData();
      return res;
    } catch (err) {
      setErrorMessage(err.message || "Failed to clear obstruction alert.");
      throw err;
    }
  };

  const handleSetSchedule = async (scheduleData) => {
    try {
      if (!session) {
        const res = await startSession(scheduleData);
        await fetchSessionData();
        return res;
      } else if (schedule) {
        const res = await updateSchedule(schedule.id, scheduleData);
        await fetchSessionData();
        return res;
      } else {
        const res = await createSchedule(scheduleData);
        await fetchSessionData();
        return res;
      }
    } catch (err) {
      setErrorMessage(err.message || "Failed to update drying schedule.");
      throw err;
    }
  };

  const handleCancelSchedule = async () => {
    try {
      if (!session || !schedule) return;
      const res = await cancelSchedule(schedule.id, session.id);
      await fetchSessionData();
      return res;
    } catch (err) {
      setErrorMessage(err.message || "Failed to cancel drying schedule.");
      throw err;
    }
  };

  const isRtdbLoading =
    isStatusLoading || isSensorsLoading || isProgressLoading;
  const isLoading = isSessionLoading || isRtdbLoading;

  return (
    <div className="section-stack">
      <MonitoringMetricsGrid
        status={rtdbStatus}
        sensors={sensors}
        isLoading={isLoading}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 md:gap-6 gap-4">
        <div className="order-2 lg:order-1 lg:row-span-2 flex flex-col">
          <DryingEstimate
            session={session}
            progressData={progressData}
            isLoading={isLoading}
          />
        </div>

        <div className="order-1 lg:order-2 flex flex-col">
          <ControlPanel
            session={session}
            deviceConnection={deviceConnection}
            motorStatus={rtdbStatus?.motorStatus}
            fault={rtdbStatus?.fault}
            hasObstruction={rtdbStatus?.hasObstruction}
            rainDetected={sensors?.rainDetected}
            pulleyPosition={rtdbStatus?.pulleyPosition}
            activeDevice={activeDevice}
            devices={devices}
            onSwitchDevice={switchDevice}
            onStartSession={handleStartSession}
            onDeploy={handleDeploy}
            onRetract={handleRetract}
            onEndSession={handleEndSession}
            onClearObstruction={handleClearObstruction}
            onError={(msg) => setErrorMessage(msg)}
          />
        </div>

        <div className="order-3 flex flex-col">
          <SchedulerSection
            session={session}
            schedule={schedule}
            deviceConnection={deviceConnection}
            onSetSchedule={handleSetSchedule}
            onCancelSchedule={handleCancelSchedule}
          />
        </div>
      </div>

      <ErrorModal
        isOpen={Boolean(errorMessage)}
        onClose={() => setErrorMessage(null)}
        title="Command Notification"
        message={errorMessage}
      />
    </div>
  );
}

export default MonitoringPage;
