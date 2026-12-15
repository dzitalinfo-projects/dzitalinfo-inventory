import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaUser, FaLock, FaEye, FaEyeSlash, FaCapsules } from "react-icons/fa";
import { API_BASE } from "../config";
import { useSwipeable } from "react-swipeable";
import { FaArrowRight } from "react-icons/fa";
import Draggable from "react-draggable";
import { useRef} from "react";

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [loginName, setLoginName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

   const [dragged, setDragged] = useState(false);
  const [dragX, setDragX] = useState(0);
  const sliderRef = useRef(null);

  const handleDrag = (e, data) => {
    setDragX(data.x);
  };

  const handleStop = (e, data) => {
    // If dragged more than 60% of the container width, trigger login
    const containerWidth = sliderRef.current.offsetWidth;
    if (data.x > containerWidth * 0.6) {
      setDragged(true);
      if (!loading) handleLogin(e);
      setTimeout(() => {
        setDragX(0);
        setDragged(false);
      }, 500);
    } else {
      setDragX(0); // Reset position
    }
  };

  const swipeHandlers = useSwipeable({
  onSwipedRight: (eventData) => {
    if (!loading) handleLogin(eventData.event);
  },
  trackMouse: true, // allows mouse drag as well as touch
});

  const handleLogin = async (e) => {
    e.preventDefault();
    
    // Validate inputs
    if (!loginName.trim()) {
      setError("Username is required");
      return;
    }
    if (!password.trim()) {
      setError("Password is required");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const loginUrl = `${API_BASE}/auth.php`;
      console.log("Attempting login at:", loginUrl);
      
      // Call your login API
      const response = await fetch(loginUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          login_name: loginName.trim(),
          login_password: password.trim(),
        }),
      });

      console.log("Response status:", response.status);
      
      const data = await response.json();
      console.log("Response data:", data);

      if (data.status === "success" && data.user) {
        // Store user data in localStorage BEFORE calling parent
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("isLoggedIn", "true");
        
        // Notify parent component and wait for state update
        onLogin(data.user);
        
        // Small delay to ensure parent state updates before navigation
        setTimeout(() => {
          navigate("/dashboard", { replace: true });
        }, 100);
      } else {
        setError(data.message || "Invalid username or password");
      }
    } catch (err) {
      console.error("Login error details:", err);
      setError("Unable to connect to server. Ensure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0f14] via-[#0f1419] to-[#1a1f2e] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo and Title */}
        <div className="text-center mb-8">
        
        </div>

        {/* Login Card */}
        <div className="bg-gradient-to-br from-[#1a2332] to-[#0f1419] border border-[#2d3e5f] rounded-2xl p-8 shadow-2xl">
           <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg">
              <FaCapsules className="text-white text-2xl" />
            </div>
            <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">
            Dzital Pharmacy
            </h1>
          </div>
          <p className="text-gray-400 text-sm text-center">Pharmacy Management System</p>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-900 border border-red-700 rounded-lg">
              <p className="text-red-200 text-sm">{error}</p>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            {/* Username Field */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                Username
              </label>
              <div className="relative">
                <FaUser className="absolute left-4 top-3.5 text-blue-400" />
                <input
                  type="text"
                  placeholder="Enter your username"
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                Password
              </label>
              <div className="relative">
                <FaLock className="absolute left-4 top-3.5 text-blue-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-11 py-3 bg-[#0f1419] border border-[#2d3e5f] rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3.5 text-gray-400 hover:text-blue-400 transition"
                  disabled={loading}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            {/* Login Button */}
           <div
  {...swipeHandlers}
  className={`w-full py-3 mt-6 flex items-center justify-center bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold rounded-lg transition cursor-pointer select-none ${
    loading ? "opacity-50 cursor-not-allowed" : "hover:from-blue-600 hover:to-blue-700"
  }`}
  style={{ userSelect: "none" }}
  tabIndex={0}
  aria-label="Swipe right to login"
>
  <span className="mr-2">Swipe right to login</span>
  <FaArrowRight className="text-xl" />
</div>


            {/* <button
  type="button"
  className="w-full mt-3 text-blue-400 hover:text-blue-500 text-sm font-medium underline transition"
  onClick={() => alert("Please contact your administrator to reset your password.")}
  disabled={loading}
>
  Forgot Password?
</button> */}
          </form>
        </div>

        {/* Footer */}
        <p className="text-center text-gray-500 text-xs mt-6">
  © 2026.Designed and developed by <a href="https://dzitalinfo.com" target="_blank" rel="noopener noreferrer" className="underline text-blue-400 hover:text-blue-600">Dzitalinfo</a>
</p>
      </div>
    </div>
  );
}
