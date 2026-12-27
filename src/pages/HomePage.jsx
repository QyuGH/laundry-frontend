import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import useRtdbListener from "../hooks/useRtdbListener";
import useDeviceWeather from "../hooks/useDeviceWeather";
import useDeviceConnection from "../hooks/useDeviceConnection";
import MetricsGrid from "../components/home/MetricsGrid";
import PlannerSection from "../components/home/PlannerSection";
import RecentActivity from "../components/home/RecentActivity";
import LocationModal from "../components/home/LocationModal";
import ErrorModal from "../components/common/ErrorModal";
import {
  getPlan,
  generatePlan,
  updateDeviceLocation,
  getDeviceLogs,
} from "../services/api";

function HomePage() {
  const { activeDeviceId } = useAuth();
  const deviceId = activeDeviceId;
  const hasDeviceAccess = !!activeDeviceId;

  const [plan, setPlan] = useState(null);
  const [isExpired, setIsExpired] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [recentLogs, setRecentLogs] = useState([]);
  const [isLogsLoading, setIsLogsLoading] = useState(true);

  const [errorMessage, setErrorMessage] = useState(null);
  const [errorTitle, setErrorTitle] = useState("Operation Failed");
  const [retryAction, setRetryAction] = useState(null);

  const {
    weather,
    locationName,
    hourLabel,
    isLoading: isWeatherLoading,
    error: weatherError,
    weatherRefetch,
  } = useDeviceWeather();

  const { data: rtdbStatus } = useRtdbListener(
    deviceId ? `devices/${deviceId}/status` : null,
  );

  const deviceConnection = useDeviceConnection(rtdbStatus, hasDeviceAccess);

  useEffect(() => {
    if (!deviceId) {
      setPlan(null);
      setIsExpired(false);
      return;
    }
    const fetchSavedPlan = async () => {
      try {
        const savedPlan = await getPlan();
        if (savedPlan) {
          setPlan(savedPlan);
          if (savedPlan.expiresAt) {
            const expiryTime = new Date(savedPlan.expiresAt).getTime();
            const nowTime = new Date().getTime();
            setIsExpired(nowTime > expiryTime);
          }
        }
      } catch {}
    };
    fetchSavedPlan();
  }, [deviceId]);

  useEffect(() => {
    if (!deviceId) {
      setRecentLogs([]);
      setIsLogsLoading(false);
      return;
    }
    const fetchLogs = async () => {
      setIsLogsLoading(true);
      try {
        const response = await getDeviceLogs(15);
        if (response && response.logs) {
          setRecentLogs(response.logs);
        }
      } catch {
      } finally {
        setIsLogsLoading(false);
      }
    };
    fetchLogs();
  }, [deviceId]);

  const handleGeneratePlan = async () => {
    setIsGenerating(true);
    try {
      const response = await generatePlan();
      setPlan(response);
      setIsExpired(false);
    } catch (err) {
      setErrorTitle("Plan Generation Failed");
      setErrorMessage(
        err.message ||
          "Failed to generate drying recommendations from forecast. Please check your network or try again.",
      );
      setRetryAction(() => handleGeneratePlan);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveLocation = async (locationData) => {
    try {
      await updateDeviceLocation(locationData);
      if (weatherRefetch) {
        await weatherRefetch();
      }
      setIsGenerating(true);
      const response = await generatePlan();
      setPlan(response);
      setIsExpired(false);
    } catch (err) {
      setErrorTitle("Location Update Failed");
      setErrorMessage(
        err.message ||
          "Failed to update device location or recalculate your plan.",
      );
      setRetryAction(() => () => handleSaveLocation(locationData));
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="section-stack">
      <MetricsGrid
        deviceConnection={deviceConnection}
        weather={weather}
        locationName={locationName}
        hourLabel={hourLabel}
        isWeatherLoading={isWeatherLoading}
        weatherError={weatherError}
      />

      <PlannerSection
        plan={plan}
        isGenerating={isGenerating}
        onGenerate={handleGeneratePlan}
        isExpired={isExpired}
        showLocationButton={hasDeviceAccess}
        onChangeLocationClick={() => setIsLocationOpen(true)}
      />

      <RecentActivity logs={recentLogs} isLoading={isLogsLoading} />

      <LocationModal
        isOpen={isLocationOpen}
        onClose={() => setIsLocationOpen(false)}
        onSave={handleSaveLocation}
      />

      <ErrorModal
        isOpen={!!errorMessage}
        onClose={() => setErrorMessage(null)}
        title={errorTitle}
        message={errorMessage}
        onRetry={retryAction}
      />
    </div>
  );
}

export default HomePage;
