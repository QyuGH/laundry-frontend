import { useState, useCallback } from "react";
import Modal from "../common/Modal";
import {
  Play,
  Pause,
  WarningCircle,
  ArrowsLeftRight,
} from "@phosphor-icons/react";

const FABRIC_OPTIONS = [
  {
    value: "synthetic",
    baselineHours: 2,
    title: "Light / Quick-Dry (Synthetic)",
    durationLabel: "~2 hrs",
    caption: "Sportswear, dri-fit shirts, jersey, swimwear, thin undergarments",
  },
  {
    value: "blended",
    baselineHours: 3,
    title: "Mixed / Everyday Wear (Blended)",
    durationLabel: "~3 hrs",
    caption:
      "Daily t-shirts, polo shirts, school uniforms, office wear, pambahay",
  },
  {
    value: "cotton",
    baselineHours: 4,
    title: "Cotton / Regular Wash (Cotton)",
    durationLabel: "~4 hrs",
    caption: "Cotton shirts, shorts, pillowcases, bedsheets, baby clothes",
  },
  {
    value: "heavy",
    baselineHours: 6,
    title: "Thick / Heavy Loads (Heavy)",
    durationLabel: "~6 hrs",
    caption: "Maong pants (jeans), bath towels, hoodies, jackets, blankets",
  },
];

function ControlPanel({
  session,
  deviceConnection,
  motorStatus,
  fault,
  hasObstruction,
  rainDetected,
  pulleyPosition,
  activeDevice,
  devices = [],
  onSwitchDevice,
  onStartSession,
  onDeploy,
  onRetract,
  onEndSession,
  onClearObstruction,
  onError,
}) {
  const [isStartModalOpen, setIsStartModalOpen] = useState(false);
  const [isPauseModalOpen, setIsPauseModalOpen] = useState(false);
  const [isEndModalOpen, setIsEndModalOpen] = useState(false);
  const [isRainBlockedModalOpen, setIsRainBlockedModalOpen] = useState(false);
  const [isSwitchModalOpen, setIsSwitchModalOpen] = useState(false);
  const [selectedSwitchId, setSelectedSwitchId] = useState(null);
  const [fabricType, setFabricType] = useState("synthetic");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);

  const sessionStatus = session?.status ?? null;
  const isOnline = deviceConnection === "online";
  const isChecking = deviceConnection === "checking";
  const isOffline = deviceConnection === "offline";

  const isInactive = !session;
  const isPending = sessionStatus === "pending";
  const isActive = sessionStatus === "active";
  const isPaused = sessionStatus === "paused";
  const isRainInterrupted = sessionStatus === "rain-interrupted";
  const isPausedOrInterrupted = isPaused || isRainInterrupted;

  const isMoving =
    isOnline &&
    (motorStatus === "moving" ||
      motorStatus === "moving_out" ||
      motorStatus === "moving_in");
  const isObstructionFault =
    isOnline && (hasObstruction === true || (fault && fault !== "NONE"));
  const isRaining = rainDetected === true;
  const isDeployedOutdoors = pulleyPosition === "drying-zone";

  const withSubmit = useCallback(
    async (actionFn) => {
      if (isSubmitting) return;
      setIsSubmitting(true);
      setActionError(null);
      try {
        await actionFn();
      } catch (err) {
        const message = err.message || "Action failed. Please try again.";
        setActionError(message);
        if (onError) onError(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [isSubmitting, onError],
  );

  const handleStartAttempt = () => {
    if (isRaining) {
      setIsRainBlockedModalOpen(true);
      return;
    }
    setActionError(null);
    setFabricType("synthetic");
    setIsStartModalOpen(true);
  };

  const handleDeployAttempt = () => {
    if (isRaining) {
      setIsRainBlockedModalOpen(true);
      return;
    }
    withSubmit(onDeploy);
  };

  const handleOpenSwitchModal = () => {
    setSelectedSwitchId(activeDevice?.id || devices[0]?.id || null);
    setIsSwitchModalOpen(true);
  };

  const handleConfirmSwitch = () => {
    if (selectedSwitchId && onSwitchDevice) {
      onSwitchDevice(selectedSwitchId);
    }
    setIsSwitchModalOpen(false);
  };

  const statusBadge = (() => {
    if (isChecking) {
      return {
        dotClass: "bg-neutral-400",
        label: "Connecting Device",
        description: "Checking hardware telemetry and connection status.",
      };
    }

    if (isOffline) {
      return {
        dotClass: "bg-danger",
        label: "Device Offline",
        description: "Device is disconnected. Ensure it is powered on.",
      };
    }

    if (isObstructionFault) {
      return {
        dotClass: "bg-danger",
        label: "Motor Obstruction Alert",
        description:
          "Pulley stopped safely. Clear the alert to retract indoors.",
      };
    }

    if (isMoving) {
      const isDeploying = motorStatus === "moving_out" || !isDeployedOutdoors;
      return {
        dotClass: "bg-warning animate-pulse",
        label: isDeploying ? "Deploying Outdoors" : "Retracting Indoors",
        description: "Clothesline is moving to target position.",
      };
    }

    if (isRainInterrupted && isRaining) {
      return {
        dotClass: "bg-warning",
        label: "Rain Interrupted",
        description: "Retracted indoors. Waiting for rain to clear.",
      };
    }

    if (isRainInterrupted && !isRaining) {
      return {
        dotClass: "bg-warning",
        label: "Rain Cleared (Pending)",
        description: "Redeployment timer running. Clothesline will redeploy.",
      };
    }

    if (isPaused) {
      return {
        dotClass: "bg-warning",
        label: "Session Paused",
        description: "Clothesline retracted indoors. Resume when ready.",
      };
    }

    if (isActive) {
      return {
        dotClass: "bg-success",
        label: "Drying in Progress",
        description: "Clothesline is deployed outside and drying.",
      };
    }

    if (isPending) {
      return {
        dotClass: "bg-neutral-400",
        label: "Scheduled",
        description: "Waiting for scheduled deployment time.",
      };
    }

    if (isInactive && isDeployedOutdoors) {
      return {
        dotClass: "bg-brand",
        label: "Rack Deployed Outdoors",
        description: "Clothesline is outdoors. You can start tracking now.",
      };
    }

    return {
      dotClass: "bg-neutral-400",
      label: "Idle / Retracted",
      description: "Clothesline is stored indoors. Ready to start drying.",
    };
  })();

  const handleConfirmStart = () =>
    withSubmit(async () => {
      const selectedFabric =
        FABRIC_OPTIONS.find((item) => item.value === fabricType) ||
        FABRIC_OPTIONS[0];
      await onStartSession({
        fabricType: selectedFabric.value,
        fabricBaselineDuration: selectedFabric.baselineHours,
      });
      setIsStartModalOpen(false);
    });

  const handleConfirmPause = () =>
    withSubmit(async () => {
      await onRetract();
      setIsPauseModalOpen(false);
    });

  const handleConfirmEnd = () =>
    withSubmit(async () => {
      await onEndSession();
      setIsEndModalOpen(false);
    });

  return (
    <section className="rounded-lg border border-border bg-surface p-6 sm:p-8 shadow-card flex flex-col gap-5 flex-1">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex flex-col">
          <span className="text-xs font-bold tracking-widest text-brand uppercase font-display">
            Controls
          </span>
          {activeDevice && (
            <span className="text-xs text-text-muted mt-0.5">
              Active:{" "}
              <span className="font-semibold text-text">
                {activeDevice.name}
              </span>
            </span>
          )}
        </div>

        {devices.length > 1 && (
          <button
            type="button"
            onClick={handleOpenSwitchModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-canvas text-xs font-semibold text-text hover:border-border-strong hover:text-brand transition-colors cursor-pointer shrink-0"
          >
            <ArrowsLeftRight className="w-3.5 h-3.5" weight="bold" />
            <span>Switch Device</span>
          </button>
        )}
      </div>

      <div className="rounded-lg border border-border bg-canvas/40 p-4.5 sm:p-5 flex flex-col gap-1.5">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusBadge.dotClass}`}
          />
          <span className="text-base font-bold font-display text-text">
            {statusBadge.label}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-text-muted leading-relaxed pl-5">
          {statusBadge.description}
        </p>
      </div>

      {actionError && (
        <div className="flex items-center gap-2 p-3 rounded-md bg-danger-soft text-danger text-xs font-medium border border-danger-border">
          <WarningCircle className="w-4 h-4 shrink-0" weight="bold" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="flex flex-col gap-3 mt-auto pt-2">
        {isChecking && (
          <p className="text-text-muted text-xs italic text-center py-2">
            Verifying connection...
          </p>
        )}

        {isOffline && (
          <p className="text-danger text-xs font-medium text-center py-2">
            Device must be online to execute commands.
          </p>
        )}

        {isOnline && isObstructionFault && (
          <button
            id="clear-obstruction-btn"
            onClick={() => withSubmit(onClearObstruction)}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-md bg-warning-soft border border-warning-border text-warning hover:bg-warning-100 font-semibold text-sm transition-all hover:-translate-y-0.5 active:translate-y-0 shadow-interactive cursor-pointer disabled:opacity-50"
          >
            <WarningCircle className="w-4 h-4" weight="bold" />
            <span>
              {isSubmitting
                ? "Resetting Indoors..."
                : "Clear Alert & Retract Indoors"}
            </span>
          </button>
        )}

        {isOnline && !isObstructionFault && isMoving && (
          <button
            disabled
            className="w-full py-3 rounded-md text-sm font-semibold border border-border bg-canvas text-text-muted opacity-60 cursor-not-allowed"
          >
            {motorStatus === "moving_in"
              ? "Retracting indoors... Please wait"
              : "Deploying outdoors... Please wait"}
          </button>
        )}

        {isOnline && !isObstructionFault && !isMoving && isInactive && (
          <button
            id="start-session-btn"
            onClick={handleStartAttempt}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-md bg-brand hover:bg-brand-600 text-white font-semibold text-sm transition-all hover:-translate-y-0.5 active:translate-y-0 shadow-interactive disabled:opacity-50 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-white" weight="fill" />
            <span>
              {isDeployedOutdoors
                ? "Track Deployed Session"
                : "Start Drying Session"}
            </span>
          </button>
        )}

        {isOnline && !isObstructionFault && !isMoving && isPending && (
          <div className="flex flex-col gap-2.5">
            <button
              id="deploy-now-btn"
              onClick={handleDeployAttempt}
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-md bg-brand hover:bg-brand-600 text-white font-semibold text-sm transition-all hover:-translate-y-0.5 active:translate-y-0 shadow-interactive disabled:opacity-50 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" weight="fill" />
              <span>Deploy Now</span>
            </button>
            <button
              id="cancel-pending-btn"
              onClick={() => setIsEndModalOpen(true)}
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-md text-xs font-semibold border border-border text-text-muted hover:text-danger hover:bg-danger-soft transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancel Session
            </button>
          </div>
        )}

        {isOnline && !isObstructionFault && !isMoving && isActive && (
          <button
            id="pause-retract-btn"
            onClick={() => {
              setActionError(null);
              setIsPauseModalOpen(true);
            }}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-md border border-danger text-danger hover:bg-danger-soft text-sm font-semibold transition-all hover:-translate-y-0.5 active:translate-y-0 cursor-pointer disabled:opacity-50"
          >
            <Pause className="w-4 h-4" weight="bold" />
            <span>Pause & Retract</span>
          </button>
        )}

        {isOnline &&
          !isObstructionFault &&
          !isMoving &&
          isPausedOrInterrupted && (
            <div className="flex flex-col gap-2.5">
              <button
                id="resume-session-btn"
                onClick={handleDeployAttempt}
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-md bg-brand hover:bg-brand-600 text-white font-semibold text-sm transition-all hover:-translate-y-0.5 active:translate-y-0 shadow-interactive disabled:opacity-50 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" weight="fill" />
                <span>Resume & Deploy</span>
              </button>

              <button
                id="end-session-btn"
                onClick={() => {
                  setActionError(null);
                  setIsEndModalOpen(true);
                }}
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-md text-xs font-semibold border border-border text-text-muted hover:text-danger hover:bg-danger-soft transition-colors disabled:opacity-50 cursor-pointer"
              >
                End Session
              </button>
            </div>
          )}
      </div>

      <Modal
        isOpen={isSwitchModalOpen}
        onClose={() => setIsSwitchModalOpen(false)}
        title="Switch Active Device"
      >
        <div className="flex flex-col gap-4">
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            Select which clothesline device you want to monitor and control.
          </p>

          <div
            role="radiogroup"
            aria-label="Select Device"
            className="flex flex-col gap-2 max-h-[55vh] overflow-y-auto pr-0.5"
          >
            {devices.map((dev) => {
              const isSelected = selectedSwitchId === dev.id;
              return (
                <button
                  key={dev.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedSwitchId(dev.id)}
                  className={`w-full text-left p-3 sm:p-3.5 rounded-md border transition-colors cursor-pointer flex flex-col gap-1 ${
                    isSelected
                      ? "border-brand bg-surface-brand"
                      : "border-border bg-canvas/40 hover:bg-surface-raised hover:border-border-strong"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-semibold font-display text-text">
                      {dev.name}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected ? "border-brand" : "border-border-strong"
                      }`}
                    >
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-brand" />
                      )}
                    </span>
                  </div>
                  <span className="text-[11px] sm:text-xs text-text-muted leading-snug">
                    {dev.shortLocationName || dev.locationName || dev.id}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border mt-1">
            <button
              onClick={() => setIsSwitchModalOpen(false)}
              className="px-4 py-2 border border-border rounded-md text-xs font-semibold text-text hover:bg-canvas transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmSwitch}
              className="px-4 py-2 rounded-md bg-brand hover:bg-brand-600 text-white font-semibold text-xs transition-all hover:-translate-y-0.5 active:translate-y-0 shadow-interactive cursor-pointer"
            >
              Switch Device
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isStartModalOpen}
        onClose={() => setIsStartModalOpen(false)}
        title={
          isDeployedOutdoors ? "Track Deployed Session" : "Start Drying Session"
        }
      >
        <div className="flex flex-col gap-4">
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            {isDeployedOutdoors
              ? "The clothesline is already outside. Select fabric type to begin tracking drying progress."
              : "Select the primary fabric type to initialize telemetry and deploy the clothesline outdoors."}
          </p>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand font-display">
              Fabric Type
            </span>
            <div
              role="radiogroup"
              aria-label="Fabric Type"
              className="flex flex-col gap-2 max-h-[55vh] overflow-y-auto pr-0.5"
            >
              {FABRIC_OPTIONS.map((option) => {
                const isSelected = fabricType === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setFabricType(option.value)}
                    className={`w-full text-left p-3 sm:p-3.5 rounded-md border transition-colors cursor-pointer flex flex-col gap-1 ${
                      isSelected
                        ? "border-brand bg-surface-brand"
                        : "border-border bg-canvas/40 hover:bg-surface-raised hover:border-border-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-semibold font-display text-text">
                        {option.title}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-pill ${
                            isSelected
                              ? "bg-brand-soft text-brand"
                              : "bg-canvas text-text-muted"
                          }`}
                        >
                          {option.durationLabel}
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            isSelected ? "border-brand" : "border-border-strong"
                          }`}
                        >
                          {isSelected && (
                            <span className="w-2 h-2 rounded-full bg-brand" />
                          )}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] sm:text-xs text-text-muted leading-snug">
                      {option.caption}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border mt-1">
            <button
              onClick={() => setIsStartModalOpen(false)}
              className="px-4 py-2 border border-border rounded-md text-xs font-semibold text-text hover:bg-canvas transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="confirm-deploy-btn"
              onClick={handleConfirmStart}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-md bg-brand hover:bg-brand-600 text-white font-semibold text-xs transition-all hover:-translate-y-0.5 active:translate-y-0 shadow-interactive disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting
                ? "Starting..."
                : isDeployedOutdoors
                  ? "Track Session"
                  : "Start & Deploy"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isPauseModalOpen}
        onClose={() => setIsPauseModalOpen(false)}
        title="Pause Drying Session"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-text-muted leading-relaxed">
            Clothesline will retract indoors and session progress will pause
            until resumed.
          </p>
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              onClick={() => setIsPauseModalOpen(false)}
              className="px-4 py-2 border border-border rounded-md text-xs font-semibold text-text hover:bg-canvas transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="confirm-pause-btn"
              onClick={handleConfirmPause}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-md border border-warning text-warning hover:bg-warning-soft font-semibold text-xs transition-all hover:-translate-y-0.5 active:translate-y-0 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Pausing..." : "Pause & Retract"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isEndModalOpen}
        onClose={() => setIsEndModalOpen(false)}
        title="End Drying Session"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-text-muted leading-relaxed">
            This will finalize and archive the current drying session. The
            clothesline will return indoors.
          </p>
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              onClick={() => setIsEndModalOpen(false)}
              className="px-4 py-2 border border-border rounded-md text-xs font-semibold text-text hover:bg-canvas transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="confirm-end-btn"
              onClick={handleConfirmEnd}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-md bg-danger hover:bg-danger-600 text-white font-semibold text-xs transition-all hover:-translate-y-0.5 active:translate-y-0 shadow-interactive cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Ending..." : "End Session"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isRainBlockedModalOpen}
        onClose={() => setIsRainBlockedModalOpen(false)}
        title={null}
      >
        <div className="flex flex-col items-center text-center gap-4 py-2">
          <div className="w-12 h-12 rounded-full bg-warning-soft text-warning border border-warning-border flex items-center justify-center shrink-0">
            <WarningCircle className="w-6 h-6" weight="bold" />
          </div>

          <div className="flex flex-col gap-1">
            <h3 className="text-base font-bold font-display text-text">
              Deployment Blocked
            </h3>
            <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
              The physical rain sensor detects active rain. Deployment is
              blocked to keep your laundry protected.
            </p>
          </div>

          <div className="w-full pt-2">
            <button
              onClick={() => setIsRainBlockedModalOpen(false)}
              className="w-full px-4 py-2.5 rounded-md border border-border text-xs font-semibold text-text hover:bg-canvas transition-colors cursor-pointer"
            >
              Understood
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}

export default ControlPanel;
