import React, { useState } from "react";
import API from "../api";
import { useNavigate, Link } from "react-router-dom";
import "../styles/Register.scss";
import MatrixBackground from "./MatrixBackground";

function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await API.post("/register", form);
      alert("Registration successful");
      navigate("/");
    } catch (err) {
      alert(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div>
    <div className="ai-background">
      <MatrixBackground />
  

  {/* Particles */}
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
</div>
    <div className="register-container">
      <div className="register-card">
        <h2 className="register-title">Create Account</h2>

        <form onSubmit={handleSubmit} className="register-form">
          <input
            className="register-input"
            type="text"
            placeholder="Full Name"
            required
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />

          <input
            className="register-input"
            type="email"
            placeholder="Email Address"
            required
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />

          <input
            className="register-input"
            type="password"
            placeholder="Password"
            required
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />

          <button className="register-button" type="submit">
            Register
          </button>
        </form>

        <p className="register-footer">
          Already have an account? <Link to="/">Login</Link>
        </p>
      </div>
    </div>
    </div>
  );
}

export default Register;