import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  updateDeviceName,
  updateDeviceLocation,
  searchLocation,
  claimDevice,
  unlinkDevice,
} from "../../services/api";
import Modal from "../common/Modal";
import {
  Broadcast,
  MapPin,
  ShieldCheck,
  Gear,
  MagnifyingGlass,
  Plus,
  Trash,
  ListBullets,
} from "@phosphor-icons/react";

function DeviceCard({ device, role, onDeviceSaved }) {
  const { devices, activeDeviceId, switchDevice, refreshDevices } = useAuth();
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [isUnlinkModalOpen, setIsUnlinkModalOpen] = useState(false);
  const [isUnlinkConfirmStep, setIsUnlinkConfirmStep] = useState(false);
  const [isAllDevicesModalOpen, setIsAllDevicesModalOpen] = useState(false);
  const [selectedUnlinkId, setSelectedUnlinkId] = useState(null);
  const [claimDeviceIdInput, setClaimDeviceIdInput] = useState("");
  const [editDevNameInput, setEditDevNameInput] = useState("");
  const [locQuery, setLocQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  const isOwner = role === "owner";
  const ownedDevices = devices.filter((d) => d.role === "owner");

  const handleOpenDeviceModal = () => {
    setEditDevNameInput(device?.name || "");
    setLocQuery(device?.locationName || "");
    setSelectedLocation(null);
    setSuggestions([]);
    setError(null);
    setIsDeviceModalOpen(true);
  };

  const handleOpenUnlinkModal = () => {
    setError(null);
    setSelectedUnlinkId(
      ownedDevices.find((d) => d.id === activeDeviceId)?.id ||
        ownedDevices[0]?.id ||
        null,
    );
    setIsUnlinkConfirmStep(false);
    setIsUnlinkModalOpen(true);
  };

  const handleLocationSearch = async () => {
    if (!locQuery.trim()) return;
    setIsSearching(true);
    try {
      const res = await searchLocation(locQuery);
      setSuggestions(res.results || []);
    } catch {
      setError("Unable to search locations right now. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSaveDevice = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      if (editDevNameInput.trim() !== device?.name && isOwner) {
        await updateDeviceName(editDevNameInput);
      }
      if (selectedLocation) {
        await updateDeviceLocation({
          locationName: selectedLocation.displayName,
          shortLocationName: selectedLocation.shortLocationName,
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude,
        });
      }
      setIsDeviceModalOpen(false);
      await refreshDevices();
      onDeviceSaved("Clothesline settings saved.");
    } catch {
      setError("Unable to update device settings right now. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClaimDevice = async (e) => {
    e.preventDefault();
    if (!claimDeviceIdInput.trim()) return;
    setIsSaving(true);
    setError(null);
    try {
      await claimDevice(claimDeviceIdInput.trim());
      setClaimDeviceIdInput("");
      setIsClaimModalOpen(false);
      await refreshDevices();
      onDeviceSaved("Device added to your account.");
    } catch (err) {
      const msg = err?.message || "";
      if (msg.includes("another account")) {
        setError(
          "This device is currently owned by another account. Ask the owner to remove it first.",
        );
      } else if (msg.includes("not found")) {
        setError("No device was found with that Device ID.");
      } else if (msg.includes("already linked")) {
        setError("This device is already linked to your account.");
      } else {
        setError("Unable to add device right now. Please try again.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleUnlinkDevice = async () => {
    const targetId = selectedUnlinkId;
    if (!targetId) {
      setError("Please select a device to remove.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await unlinkDevice(targetId);
      setIsUnlinkModalOpen(false);
      setIsUnlinkConfirmStep(false);
      await refreshDevices();
      onDeviceSaved("Device removed from your account.");
    } catch {
      setError("Unable to remove device right now. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const unlinkTargetDevice =
    ownedDevices.find((d) => d.id === selectedUnlinkId) || device;

  return (
    <section className="rounded-lg border border-border bg-surface p-5 sm:p-6 shadow-card flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-col">
          <span className="text-xs font-bold tracking-wider text-brand uppercase font-display">
            Hardware
          </span>
          <h3 className="text-lg font-bold font-display text-text mt-0.5">
            Active Clothesline Device
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            Currently viewing and configuring your active clothesline device.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {devices.length > 0 && (
            <button
              onClick={() => setIsAllDevicesModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold border border-border text-text bg-canvas hover:border-border-strong hover:text-brand transition-colors shrink-0 cursor-pointer"
            >
              <ListBullets className="w-4 h-4" weight="bold" />
              <span>View All ({devices.length})</span>
            </button>
          )}

          {(isOwner || !device) && (
            <button
              onClick={() => {
                setError(null);
                setClaimDeviceIdInput("");
                setIsClaimModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-brand hover:bg-brand-600 text-white transition-all shadow-xs shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" weight="bold" />
              <span>Add Device</span>
            </button>
          )}

          {device && (
            <button
              onClick={handleOpenDeviceModal}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold border border-border text-text bg-surface hover:bg-canvas hover:border-border-strong hover:text-brand hover:-translate-y-0.5 active:translate-y-0 transition-all shadow-xs shrink-0 cursor-pointer"
            >
              <Gear className="w-4 h-4" weight="bold" />
              <span>Edit Configuration</span>
            </button>
          )}
        </div>
      </div>

      {device ? (
        <>
          <div className="flex flex-col divide-y divide-border">
            <div className="flex items-center justify-between py-3.5 gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-9 h-9 rounded-md bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <Broadcast className="w-5 h-5" weight="bold" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand font-display">
                    Active Clothesline Name
                  </span>
                  <span className="text-sm sm:text-base font-bold font-display text-text mt-0.5 truncate">
                    {device?.name || "Main Clothesline"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between py-3.5 gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-9 h-9 rounded-md bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" weight="bold" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand font-display">
                    Location
                  </span>
                  <span className="text-sm font-medium text-text mt-0.5 truncate">
                    {device?.locationName || "No location configured"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between py-3.5 gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-9 h-9 rounded-md bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" weight="bold" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand font-display">
                    Access Role
                  </span>
                  <span className="text-sm font-semibold text-text mt-0.5 capitalize">
                    {role || "Member"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {isOwner && (
            <div className="pt-2 border-t border-border flex justify-end">
              <button
                onClick={handleOpenUnlinkModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold border border-danger text-danger hover:bg-danger-soft transition-colors cursor-pointer"
              >
                <Trash className="w-4 h-4" weight="bold" />
                <span>Remove Device</span>
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-text-muted py-4 text-center">
          No device is currently linked to this account. Click{" "}
          <span className="font-semibold text-text">Add Device</span> to link
          one using its Device ID.
        </p>
      )}

      <Modal
        isOpen={isAllDevicesModalOpen}
        onClose={() => setIsAllDevicesModalOpen(false)}
        title="All Linked Devices"
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 max-h-[55vh] overflow-y-auto pr-0.5">
            {devices.map((dev) => {
              const isCurrent = dev.id === activeDeviceId;
              return (
                <div
                  key={dev.id}
                  className={`p-3 sm:p-3.5 rounded-md border flex items-center justify-between gap-3 ${
                    isCurrent
                      ? "border-brand bg-surface-brand"
                      : "border-border bg-canvas/40"
                  }`}
                >
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-semibold font-display text-text truncate">
                        {dev.name}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-pill bg-brand-soft text-brand shrink-0">
                          Active
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-text-muted truncate">
                      {dev.shortLocationName || dev.locationName || dev.id}
                    </span>
                  </div>

                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => {
                        switchDevice(dev.id);
                        setIsAllDevicesModalOpen(false);
                      }}
                      className="px-3 py-1.5 rounded-md border border-border bg-surface text-xs font-semibold text-text hover:text-brand hover:border-border-strong transition-colors shrink-0 cursor-pointer"
                    >
                      Set Active
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setIsAllDevicesModalOpen(false)}
              className="px-4 py-2 border border-border rounded-md text-xs font-semibold text-text hover:bg-canvas transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isClaimModalOpen}
        onClose={() => setIsClaimModalOpen(false)}
        title="Add Device by ID"
      >
        <form onSubmit={handleClaimDevice} className="flex flex-col gap-4">
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            Enter the Device ID printed on your Laun-Dry unit to link it to your
            account.
          </p>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-brand font-display">
              Device ID
            </label>
            <input
              type="text"
              value={claimDeviceIdInput}
              onChange={(e) => setClaimDeviceIdInput(e.target.value)}
              placeholder="Enter device ID"
              required
              className="w-full px-3.5 py-2.5 rounded-md border border-border bg-canvas text-text text-sm focus:outline-none focus:border-brand transition-colors"
            />
          </div>
          {error && <p className="text-xs text-danger font-medium">{error}</p>}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setIsClaimModalOpen(false)}
              className="px-4 py-2 border border-border rounded-md text-xs font-semibold text-text hover:bg-canvas transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-md bg-brand hover:bg-brand-600 text-white font-semibold text-xs transition-all cursor-pointer disabled:opacity-50"
            >
              {isSaving ? "Adding..." : "Add Device"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isUnlinkModalOpen}
        onClose={() => {
          setIsUnlinkModalOpen(false);
          setIsUnlinkConfirmStep(false);
        }}
        title={isUnlinkConfirmStep ? "Confirm Device Removal" : "Remove Device"}
      >
        <div className="flex flex-col gap-4">
          {!isUnlinkConfirmStep ? (
            <>
              <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                Select which owned device you want to remove from your account.
              </p>
              <div
                role="radiogroup"
                aria-label="Select Device to Remove"
                className="flex flex-col gap-2 max-h-[55vh] overflow-y-auto pr-0.5"
              >
                {ownedDevices.map((dev) => {
                  const isSelected = selectedUnlinkId === dev.id;
                  return (
                    <button
                      key={dev.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedUnlinkId(dev.id)}
                      className={`w-full text-left p-3 rounded-md border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? "border-danger bg-danger-soft/40"
                          : "border-border bg-canvas/40 hover:bg-surface-raised"
                      }`}
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs sm:text-sm font-semibold font-display text-text truncate">
                          {dev.name}
                        </span>
                        <span className="text-[11px] text-text-muted truncate">
                          {dev.shortLocationName || dev.locationName || dev.id}
                        </span>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected ? "border-danger" : "border-border-strong"
                        }`}
                      >
                        {isSelected && (
                          <span className="w-2 h-2 rounded-full bg-danger" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              {error && (
                <p className="text-xs text-danger font-medium">{error}</p>
              )}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsUnlinkModalOpen(false)}
                  className="px-4 py-2 border border-border rounded-md text-xs font-semibold text-text hover:bg-canvas transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setIsUnlinkConfirmStep(true)}
                  disabled={!selectedUnlinkId}
                  className="px-4 py-2 rounded-md bg-danger hover:bg-danger-600 text-white font-semibold text-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  Continue
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-text-muted leading-relaxed">
                Are you sure you want to remove{" "}
                <span className="font-semibold text-text">
                  {unlinkTargetDevice?.name || selectedUnlinkId}
                </span>{" "}
                from your account? All household members will also be unlinked,
                and another account will be able to claim its Device ID.
              </p>

              {error && (
                <p className="text-xs text-danger font-medium">{error}</p>
              )}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsUnlinkConfirmStep(false)}
                  disabled={isSaving}
                  className="px-4 py-2 border border-border rounded-md text-xs font-semibold text-text hover:bg-canvas transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleUnlinkDevice}
                  disabled={isSaving}
                  className="px-4 py-2 rounded-md bg-danger hover:bg-danger-600 text-white font-semibold text-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? "Removing..." : "Confirm Remove"}
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={isDeviceModalOpen}
        onClose={() => setIsDeviceModalOpen(false)}
        title="Edit Hardware Configuration"
      >
        <form onSubmit={handleSaveDevice} className="flex flex-col gap-4">
          {isOwner && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-brand font-display">
                Clothesline Name
              </label>
              <input
                type="text"
                value={editDevNameInput}
                onChange={(e) => setEditDevNameInput(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-md border border-border bg-canvas text-text text-sm focus:outline-none focus:border-brand transition-colors"
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-brand font-display">
              Search Location
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={locQuery}
                onChange={(e) => setLocQuery(e.target.value)}
                placeholder="City or municipality..."
                className="flex-1 px-3.5 py-2.5 rounded-md border border-border bg-canvas text-text text-sm focus:outline-none focus:border-brand transition-colors"
              />
              <button
                type="button"
                onClick={handleLocationSearch}
                disabled={isSearching}
                className="px-3.5 py-2.5 rounded-md border border-border bg-canvas text-text hover:text-brand transition-colors cursor-pointer"
              >
                <MagnifyingGlass className="w-4 h-4" weight="bold" />
              </button>
            </div>
          </div>

          {suggestions.length > 0 && (
            <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto border border-border rounded-md p-1.5 bg-canvas">
              {suggestions.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedLocation(item);
                    setLocQuery(item.displayName);
                    setSuggestions([]);
                  }}
                  className="text-left px-3 py-2 rounded text-xs text-text hover:bg-surface-raised transition-colors cursor-pointer"
                >
                  {item.displayName}
                </button>
              ))}
            </div>
          )}

          {error && <p className="text-xs text-danger font-medium">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setIsDeviceModalOpen(false)}
              className="px-4 py-2 border border-border rounded-md text-xs font-semibold text-text hover:bg-canvas transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-md bg-brand hover:bg-brand-600 text-white font-semibold text-xs transition-all cursor-pointer disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

export default DeviceCard;
