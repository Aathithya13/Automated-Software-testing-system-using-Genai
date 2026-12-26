import { Routes, Route } from "react-router-dom";
import TestcaseGenerator from "./Components/TestcaseGenerator";
import Login from "./Components/Login";
import Register from "./Components/Register";
import ProtectedRoute from "./Components/ProtectedRoute";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={
    <ProtectedRoute>
      <TestcaseGenerator />
    </ProtectedRoute>
  }
/>
    </Routes>
  );
}

export default App;
