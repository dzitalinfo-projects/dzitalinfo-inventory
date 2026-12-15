import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FaUser, FaLock, FaEye, FaEyeSlash, FaCapsules } from "react-icons/fa";
import { API_BASE } from "../config";
import { getRenewalStatus } from "../utils/renewal";
import RenewalNotice from "../components/RenewalNotice";

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [loginName, setLoginName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState("");
  const [mounted, setMounted] = useState(false);
  // Add a new state for clientCode
const [clientCode, setClientCode] = useState("");
  const [renewalModal, setRenewalModal] = useState({ show: false, info: null, company: null });
  const proceedRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;
    let w = (canvas.width = canvas.offsetWidth);
    let h = (canvas.height = canvas.offsetHeight);

    const resize = () => {
      w = canvas.width = canvas.offsetWidth;
      h = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener("resize", resize);

    const dots = Array.from({ length: 50 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.5 + 0.5,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      o: Math.random() * 0.3 + 0.1,
    }));

    const draw = () => {
      ctx.fillStyle = "rgba(10, 14, 39, 0.1)";
      ctx.fillRect(0, 0, w, h);

      dots.forEach((d) => {
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < 0 || d.x > w) d.vx *= -1;
        if (d.y < 0 || d.y > h) d.vy *= -1;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(99, 150, 255, ${d.o})`;
        ctx.fill();
      });

      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const dx = dots[i].x - dots[j].x;
          const dy = dots[i].y - dots[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(dots[i].x, dots[i].y);
            ctx.lineTo(dots[j].x, dots[j].y);
            ctx.strokeStyle = `rgba(99, 150, 255, ${0.08 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }
      animId = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginName.trim()) {
      setError("Username is required");
      return;
    }
    if (!password.trim()) {
      setError("Password is required");
      return;
    }
	
	if (!clientCode.trim()) {
    setError("Client Code is required");
    return;
  }
	
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/auth.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          login_name: loginName.trim(),
          login_password: password.trim(),
		  client_code: clientCode.trim(), // Send the dynamic DB identifier
        }),
      });
      const data = await response.json();
      if (data.status === "success" && data.user) {
		localStorage.setItem("client_code", clientCode.trim());
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("user_id", data.user.id); // ← ADD THIS
        localStorage.setItem("user_name", data.user.login_name);

        localStorage.removeItem("salesFilterFromDate");
        localStorage.removeItem("salesFilterToDate");
        localStorage.removeItem("purchaseFilterFromDate");
        localStorage.removeItem("purchaseFilterToDate");
        localStorage.removeItem("prebillFilterFromDate");
        localStorage.removeItem("prebillFilterToDate");
        localStorage.removeItem("opReportFromDate");
        localStorage.removeItem("opReportToDate");
        const goToApp = () => {
          onLogin(data.user);
          setTimeout(() => navigate("/dashboard", { replace: true }), 100);
        };

        const info = getRenewalStatus(data.company);
        if (["reminder", "grace", "blocked"].includes(info.state)) {
          proceedRef.current = goToApp;
          setRenewalModal({ show: true, info, company: data.company });
        } else {
          goToApp();
        }
      } else {
        setError(data.message || "Invalid username or password");
      }
    } catch (err) {
      setError("Unable to connect to server. Ensure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&family=Sora:wght@400;500;600&display=swap');

        * { box-sizing: border-box; }

        .login-root {
          min-height: 100vh;
          background: linear-gradient(135deg, #0a0e27 0%, #0f1729 50%, #1a1f3a 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          font-family: 'Sora', sans-serif;
          position: relative;
          overflow: hidden;
        }

        /* Animated background */
        .login-canvas {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
        }

        /* Floating glow orbs */
        .glow-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(60px);
          pointer-events: none;
          opacity: 0.6;
        }

        .glow-orb-1 {
          width: 300px;
          height: 300px;
          background: radial-gradient(circle, rgba(99, 150, 255, 0.12) 0%, transparent 70%);
          top: -100px;
          left: -100px;
          animation: orbit1 8s ease-in-out infinite;
        }

        .glow-orb-2 {
          width: 250px;
          height: 250px;
          background: radial-gradient(circle, rgba(59, 130, 246, 0.1) 0%, transparent 70%);
          bottom: -80px;
          right: -50px;
          animation: orbit2 10s ease-in-out infinite;
        }

        @keyframes orbit1 {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(30px, 40px); }
        }

        @keyframes orbit2 {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(-30px, -40px); }
        }

        /* Main container */
        .login-container {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          max-width: 420px;
          position: relative;
          z-index: 10;
        }

        /* Form card */
        .login-card {
          width: 100%;
          max-width: 420px;
          background: rgba(15, 23, 42, 0.4);
          border: 1px solid rgba(99, 150, 255, 0.15);
          border-radius: 28px;
          padding: 52px 44px;
          backdrop-filter: blur(40px);
          box-shadow:
            0 0 0 1px rgba(255, 255, 255, 0.05),
            0 8px 32px rgba(0, 0, 0, 0.3),
            inset 0 1px 0 rgba(99, 150, 255, 0.1),
            0 0 60px rgba(99, 150, 255, 0.06);
          opacity: 0;
          transform: translateY(40px);
          animation: slideInCardUp 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          animation-delay: 0.1s;
          position: relative;
        }

        .login-card::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 28px;
          padding: 1px;
          background: linear-gradient(135deg, rgba(99, 150, 255, 0.2) 0%, rgba(59, 130, 246, 0.1) 100%);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }

        @keyframes slideInCardUp {
          from {
            opacity: 0;
            transform: translateY(40px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Card header */
        .login-card-header {
          text-align: center;
          margin-bottom: 40px;
          display: flex;
          flex-direction: column;
          align-items: center;
          animation: fadeInDown 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          opacity: 0;
          animation-delay: 0.2s;
        }

        @keyframes fadeInDown {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .login-card-logo-box {
          width: 64px;
          height: 64px;
          border-radius: 16px;
          background: linear-gradient(135deg, #6396ff 0%, #3b82f6 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 28px;
          margin-bottom: 18px;
          position: relative;
          overflow: hidden;
          box-shadow: 
            0 0 0 3px rgba(99, 150, 255, 0.15),
            0 12px 28px rgba(99, 150, 255, 0.25),
            inset 0 1px 0 rgba(255, 255, 255, 0.2);
          animation: float-icon 3s ease-in-out infinite;
        }

        .login-card-logo-box::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(45deg, transparent 30%, rgba(255, 255, 255, 0.1) 50%, transparent 70%);
          animation: shimmer 3s infinite;
        }

        @keyframes float-icon {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }

        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }

        .login-card-header h3 {
          font-family: 'Poppins', sans-serif;
          font-size: 24px;
          font-weight: 700;
          color: #ffffff;
          margin: 0;
          letter-spacing: -0.4px;
          background: linear-gradient(135deg, #ffffff 0%, rgba(255, 255, 255, 0.8) 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .login-card-header p {
          font-size: 12px;
          color: rgba(99, 150, 255, 0.6);
          margin: 6px 0 0 0;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          font-weight: 600;
          position: relative;
        }

        .login-card-header p::after {
          content: '';
          position: absolute;
          bottom: -8px;
          left: 50%;
          transform: translateX(-50%);
          width: 40px;
          height: 2px;
          background: linear-gradient(90deg, transparent, rgba(99, 150, 255, 0.6), transparent);
          border-radius: 1px;
          animation: expandLine 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.3s forwards;
          opacity: 0;
        }

        @keyframes expandLine {
          from {
            width: 0;
            opacity: 0;
          }
          to {
            width: 40px;
            opacity: 1;
          }
        }

        /* Form fields */
        .login-form-group {
          margin-bottom: 26px;
          animation: fadeInUp 0.6s ease-out forwards;
          opacity: 0;
        }

        .login-form-group:nth-child(1) { animation-delay: 0.35s; }
        .login-form-group:nth-child(2) { animation-delay: 0.45s; }
        .login-form-group:nth-child(3) { animation-delay: 0.55s; }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(15px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .login-label {
          display: block;
          font-size: 12px;
          font-weight: 600;
          color: rgba(99, 150, 255, 0.5);
          margin-bottom: 10px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .login-form-group.active .login-label {
          color: rgba(99, 150, 255, 0.9);
          letter-spacing: 0.1em;
        }

        .login-input-wrapper {
          position: relative;
        }

        .login-input-icon {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          color: rgba(99, 150, 255, 0.35);
          font-size: 16px;
          pointer-events: none;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .login-input {
          width: 100%;
          background: rgba(99, 150, 255, 0.03);
          border: 1.5px solid rgba(99, 150, 255, 0.1);
          border-radius: 14px;
          padding: 14px 16px 14px 48px;
          color: #ffffff;
          font-size: 14px;
          font-family: 'Sora', sans-serif;
          outline: none;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          caret-color: rgba(99, 150, 255, 0.8);
          position: relative;
        }

        .login-input::placeholder {
          color: rgba(255, 255, 255, 0.12);
        }

        .login-form-group.active .login-input-icon {
          color: rgba(99, 150, 255, 0.8);
          transform: translateY(-50%) scale(1.2) translateX(2px);
        }

        .login-input:focus {
          background: rgba(99, 150, 255, 0.08);
          border-color: rgba(99, 150, 255, 0.35);
          box-shadow: 
            0 0 0 4px rgba(99, 150, 255, 0.1),
            inset 0 1px 2px rgba(255, 255, 255, 0.04),
            0 8px 24px rgba(99, 150, 255, 0.12);
          transform: translateY(-2px);
        }

        .login-input:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* Password toggle */
        .login-pw-toggle {
          position: absolute;
          right: 16px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          color: rgba(99, 150, 255, 0.35);
          cursor: pointer;
          padding: 8px;
          font-size: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          border-radius: 8px;
        }

        .login-pw-toggle:hover {
          color: rgba(99, 150, 255, 0.8);
          background: rgba(99, 150, 255, 0.1);
          transform: translateY(-50%) scale(1.15);
        }

        .login-pw-toggle.blink {
          animation: blink-effect 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes blink-effect {
          0%, 100% { transform: translateY(-50%) scaleY(1); }
          50% { transform: translateY(-50%) scaleY(0.05); }
        }

        /* Error message */
        .login-error {
          background: rgba(239, 68, 68, 0.08);
          border: 1.5px solid rgba(239, 68, 68, 0.3);
          border-radius: 14px;
          padding: 14px 16px;
          margin-bottom: 24px;
          font-size: 13px;
          color: rgba(248, 113, 113, 0.95);
          display: flex;
          align-items: center;
          gap: 10px;
          animation: slideInError 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes slideInError {
          from {
            opacity: 0;
            transform: translateX(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        .login-error::before {
          content: '⚠';
          flex-shrink: 0;
          font-weight: 600;
        }

        /* Submit button */
        .login-submit-btn {
          width: 100%;
          margin-top: 16px;
          padding: 15px;
          border-radius: 14px;
          border: 1.5px solid rgba(99, 150, 255, 0.3);
          background: linear-gradient(135deg, rgba(99, 150, 255, 0.95) 0%, rgba(59, 130, 246, 0.95) 100%);
          color: #ffffff;
          font-family: 'Sora', sans-serif;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          letter-spacing: 0.04em;
          position: relative;
          overflow: hidden;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          box-shadow: 
            0 8px 24px rgba(99, 150, 255, 0.25),
            inset 0 1px 0 rgba(255, 255, 255, 0.15);
          animation: slideInBtn 0.6s cubic-bezier(0.16, 1, 0.3, 1) 0.55s forwards;
          opacity: 0;
        }

        @keyframes slideInBtn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .login-submit-btn:not(:disabled):hover {
          background: linear-gradient(135deg, rgba(99, 150, 255, 1) 0%, rgba(59, 130, 246, 1) 100%);
          box-shadow: 
            0 12px 36px rgba(99, 150, 255, 0.4),
            inset 0 1px 0 rgba(255, 255, 255, 0.2);
          transform: translateY(-3px);
          border-color: rgba(99, 150, 255, 0.5);
        }

        .login-submit-btn:not(:disabled):active {
          transform: translateY(-1px);
        }

        .login-submit-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .login-btn-content {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .login-spinner {
          width: 14px;
          height: 14px;
          border: 2.5px solid rgba(255, 255, 255, 0.15);
          border-top-color: #ffffff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        /* Footer */
        .login-footer {
          text-align: center;
          margin-top: 36px;
          font-size: 12px;
          color: rgba(255, 255, 255, 0.25);
          opacity: 0;
          animation: fadeIn 0.6s ease-out forwards;
          animation-delay: 0.8s;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .login-footer a {
          color: rgba(99, 150, 255, 0.7);
          text-decoration: none;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          font-weight: 600;
          position: relative;
        }

        .login-footer a::after {
          content: '';
          position: absolute;
          bottom: -2px;
          left: 0;
          width: 0;
          height: 1.5px;
          background: linear-gradient(90deg, rgba(99, 150, 255, 0.7), transparent);
          transition: width 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .login-footer a:hover {
          color: rgba(99, 150, 255, 1);
        }

        .login-footer a:hover::after {
          width: 100%;
        }

        /* Responsive */
        @media (max-width: 480px) {
          .login-root {
            padding: 16px;
          }

          .login-card {
            padding: 36px 24px;
            border-radius: 24px;
          }

          .login-card-header {
            margin-bottom: 32px;
          }

          .login-card-logo-box {
            width: 56px;
            height: 56px;
            font-size: 24px;
          }

          .login-card-header h3 {
            font-size: 20px;
          }

          .login-form-group {
            margin-bottom: 22px;
          }

          .glow-orb {
            opacity: 0.4;
          }
        }
      `}</style>

      <div className="login-root">
        {renewalModal.show && (
          <RenewalNotice
            info={renewalModal.info}
            company={renewalModal.company}
            closeLabel="Continue"
            onClose={() => proceedRef.current && proceedRef.current()}
          />
        )}

        <div className="glow-orb glow-orb-1" />
        <div className="glow-orb glow-orb-2" />
        <canvas ref={canvasRef} className="login-canvas" />

        <div className="login-container">
          <div className="login-card">
            <div className="login-card-header">
              <div className="login-card-logo-box">
                <FaCapsules />
              </div>
              <h3>Dzital Inventory</h3>
              <p>Management System</p>
            </div>

            {error && <div className="login-error">{error}</div>}

            <form onSubmit={handleLogin} autoComplete="off">
              <div
                className={`login-form-group${focused === "user" ? " active" : ""}`}
                onMouseEnter={() => setFocused("user")}
                onMouseLeave={() => setFocused("")}
              >
                <label className="login-label">Username</label>
                <div className="login-input-wrapper">
                  <FaUser className="login-input-icon" />
                  <input
                    type="text"
                    className="login-input"
                    placeholder="Enter your username"
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    onFocus={() => setFocused("user")}
                    onBlur={() => setFocused("")}
                    disabled={loading}
                    autoComplete="username"
                  />
                </div>
              </div>

              <div
                className={`login-form-group${focused === "pass" ? " active" : ""}`}
                onMouseEnter={() => setFocused("pass")}
                onMouseLeave={() => setFocused("")}
              >
                <label className="login-label">Password</label>
                <div className="login-input-wrapper">
                  <FaLock className="login-input-icon" />
                  <input
                    type={showPassword ? "text" : "password"}
                    className="login-input"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocused("pass")}
                    onBlur={() => setFocused("")}
                    disabled={loading}
                    autoComplete="current-password"
                    style={{ paddingRight: 48 }}
                  />
                  <EyeToggle
                    show={showPassword}
                    onToggle={() => setShowPassword((p) => !p)}
                    disabled={loading}
                  />
                </div>
              </div>
			 
				<div className={`login-form-group${focused === "client" ? " active" : ""}`}>
				  <label className="login-label">Client Code</label>
				  <div className="login-input-wrapper">
					<FaCapsules className="login-input-icon" />
					<input
					  type="text"
					  className="login-input"
					  placeholder="e.g. client001"
					  value={clientCode}
					  onChange={(e) => setClientCode(e.target.value)}
					  onFocus={() => setFocused("client")}
					  onBlur={() => setFocused("")}
					  disabled={loading}
					/>
				  </div>
				</div>

              <div className="login-form-group">
                <button
                  type="submit"
                  className="login-submit-btn"
                  disabled={loading}
                >
                  <span className="login-btn-content">
                    {loading && <span className="login-spinner" />}
                    <span>{loading ? "Signing in…" : "Sign In"}</span>
                  </span>
                </button>
              </div>
            </form>

            <div className="login-footer">
              © 2026 · Designed by{" "}
              <a
                href="https://dzitalinfo.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                Dzitalinfo
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function EyeToggle({ show, onToggle, disabled }) {
  const [blink, setBlink] = useState(false);
  const handle = () => {
    setBlink(true);
    setTimeout(() => setBlink(false), 200);
    onToggle();
  };
  return (
    <button
      type="button"
      className={`login-pw-toggle${blink ? " blink" : ""}`}
      onClick={handle}
      disabled={disabled}
      tabIndex={-1}
      aria-label={show ? "Hide password" : "Show password"}
    >
      {show ? <FaEyeSlash /> : <FaEye />}
    </button>
  );
}
