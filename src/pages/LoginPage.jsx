import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase/firebaseConfig";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { registerUser, claimDevice } from "../services/api";
import PasswordInput from "../components/common/PasswordInput";
import { Sun, Moon } from "@phosphor-icons/react";
import logo from "../assets/logo/logo.png";

function LoginPage() {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [showDeviceStep, setShowDeviceStep] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [deviceIdInput, setDeviceIdInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const { user, authLoading, refreshDevices } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const isDark = theme === "dark";

  useEffect(() => {
    if (!authLoading && user && !showDeviceStep) {
      navigate("/", { replace: true });
    }
  }, [user, authLoading, showDeviceStep, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (isRegisterMode) {
        await registerUser({ name, email, password });
        await signInWithEmailAndPassword(auth, email, password);
        setShowDeviceStep(true);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        navigate("/", { replace: true });
      }
    } catch (err) {
      if (isRegisterMode) {
        const msg = err?.message || "";
        if (msg.includes("already exists")) {
          setError("An account with this email already exists.");
        } else if (msg.includes("at least 6")) {
          setError("Password must be at least 6 characters.");
        } else {
          setError("Unable to create account. Please try again.");
        }
      } else {
        setError("Invalid email or password. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleClaimAfterRegister = async (e) => {
    e.preventDefault();
    if (!deviceIdInput.trim()) return;
    setError(null);
    setIsLoading(true);

    try {
      await claimDevice(deviceIdInput.trim());
      await refreshDevices();
      navigate("/", { replace: true });
    } catch (err) {
      const msg = err?.message || "";
      if (msg.includes("another account")) {
        setError(
          "This device is currently owned by another account. Ask the owner to remove it first.",
        );
      } else if (msg.includes("not found")) {
        setError("No device was found with that Device ID.");
      } else {
        setError(
          "Unable to link device right now. You can skip and add it later in Settings.",
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkipDevice = () => {
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen min-h-[100dvh] bg-canvas text-text font-body flex items-center justify-center p-4 sm:p-6 transition-colors duration-150 relative">
      <div className="absolute top-5 right-5 sm:top-6 sm:right-6">
        <button
          type="button"
          onClick={toggleTheme}
          className="relative flex items-center p-1 rounded-pill border border-border bg-surface hover:border-border-strong transition-all cursor-pointer shadow-xs"
          aria-label="Toggle theme"
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
        >
          <div
            className={`flex items-center justify-center w-7 h-7 rounded-full transition-all duration-200 ${
              !isDark
                ? "bg-brand text-white shadow-sm"
                : "text-text-muted hover:text-text"
            }`}
          >
            <Sun className="w-4 h-4" weight={!isDark ? "fill" : "regular"} />
          </div>

          <div
            className={`flex items-center justify-center w-7 h-7 rounded-full transition-all duration-200 ${
              isDark
                ? "bg-brand text-white shadow-sm"
                : "text-text-muted hover:text-text"
            }`}
          >
            <Moon className="w-4 h-4" weight={isDark ? "fill" : "regular"} />
          </div>
        </button>
      </div>

      <div className="w-full max-w-sm bg-surface border border-border rounded-xl p-6 sm:p-8 shadow-card flex flex-col gap-6">
        <div className="flex flex-col items-center text-center">
          <img
            src={logo}
            alt="Laun-Dry"
            className="w-12 h-12 object-contain mb-3"
          />
          <h1 className="text-xl font-bold font-display text-text">Laun-Dry</h1>
          <p className="text-xs text-text-muted mt-1">
            {showDeviceStep
              ? "Link your Laun-Dry device to get started"
              : isRegisterMode
                ? "Create your Laun-Dry account"
                : "Sign in to manage your automated clothesline"}
          </p>
        </div>

        {showDeviceStep ? (
          <form
            onSubmit={handleClaimAfterRegister}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-brand font-display">
                Device ID
              </label>
              <input
                type="text"
                value={deviceIdInput}
                onChange={(e) => setDeviceIdInput(e.target.value)}
                placeholder="Enter device ID"
                required
                className="w-full px-3.5 py-2.5 rounded-md border border-border bg-canvas text-text text-sm focus:outline-none focus:border-brand transition-colors"
              />
            </div>

            {error && (
              <p className="text-xs text-danger font-medium text-center">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 rounded-md bg-brand hover:bg-brand-600 text-white font-semibold text-sm transition-all shadow-interactive cursor-pointer disabled:opacity-50"
            >
              {isLoading ? "Linking..." : "Add Device"}
            </button>

            <button
              type="button"
              onClick={handleSkipDevice}
              disabled={isLoading}
              className="w-full py-2 rounded-md border border-border text-xs font-semibold text-text-muted hover:text-text hover:bg-canvas transition-colors cursor-pointer"
            >
              Skip for now
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {isRegisterMode && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-brand font-display">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Juan Dela Cruz"
                    required
                    className="w-full px-3.5 py-2.5 rounded-md border border-border bg-canvas text-text text-sm focus:outline-none focus:border-brand transition-colors"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-brand font-display">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full px-3.5 py-2.5 rounded-md border border-border bg-canvas text-text text-sm focus:outline-none focus:border-brand transition-colors"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-brand font-display">
                  Password
                </label>
                <PasswordInput
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              {error && (
                <p className="text-xs text-danger font-medium text-center">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 rounded-md bg-brand hover:bg-brand-600 text-white font-semibold text-sm transition-all shadow-interactive cursor-pointer disabled:opacity-50"
              >
                {isLoading
                  ? isRegisterMode
                    ? "Creating Account..."
                    : "Signing In..."
                  : isRegisterMode
                    ? "Create Account"
                    : "Sign In"}
              </button>
            </form>

            <div className="text-center pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode((prev) => !prev);
                  setError(null);
                }}
                className="text-xs font-semibold text-brand hover:underline cursor-pointer"
              >
                {isRegisterMode
                  ? "Already have an account? Sign In"
                  : "Don't have an account? Create Account"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default LoginPage;
