import React, { useState } from "react";
import API from "../api";
import { useNavigate, Link } from "react-router-dom";
import "../styles/Login.scss"; // your final SCSS
import MatrixBackground from "./MatrixBackground";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post("/login", { email, password });
      localStorage.setItem("token", res.data.token);
      navigate("/dashboard");
    } catch (err) {
      alert(err.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className="login-page">
      {/* Matrix rain background */}
      <MatrixBackground />

      {/* Floating particles */}
      {Array.from({ length: 40 }).map((_, i) => {
        const size = 2 + Math.random() * 4;
        const speed = 6 + Math.random() * 10;
        return (
          <div
            key={i}
            className="particle"
            style={{
              width: `${size}px`,
              height: `${size}px`,
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animationDuration: `${speed}s`,
            }}
          ></div>
        );
      })}

      {/* Login card */}
      <div className="login-container">
        <div className="login-card">
          <h2 className="login-title">Welcome Back</h2>

          <form onSubmit={handleLogin} className="login-form">
            <input
              className="login-input"
              type="email"
              placeholder="Email Address"
              required
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              className="login-input"
              type="password"
              placeholder="Password"
              required
              onChange={(e) => setPassword(e.target.value)}
            />
            <button className="login-button" type="submit">
              Login
            </button>
          </form>

          <p className="login-footer">
            New user? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;