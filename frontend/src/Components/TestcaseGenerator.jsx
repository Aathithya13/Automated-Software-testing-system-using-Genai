import React, { useState, useEffect, useRef } from "react";
import API from "../api";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import Editor from "@monaco-editor/react";
import "../styles/TestcaseGenerator.scss";

import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  PointElement,
  LineElement,
} from "chart.js";

import { Pie } from "react-chartjs-2";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  PointElement,
  LineElement
);

function TestcaseGenerator() {
  const [problem, setProblem] = useState("");
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [history, setHistory] = useState([]);
  const [testCaseStats, setTestCaseStats] = useState([]);
  const [confidence, setConfidence] = useState(0);
  const [generatedDoc, setGeneratedDoc] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [aiSteps, setAiSteps] = useState([]);
  const fileRef = useRef();
  const [flowchart, setFlowchart] = useState("");
  const [asciiFlow, setAsciiFlow] = useState("");
  const [inputMode, setInputMode] = useState("code"); 
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState("");



  useEffect(() => {
    fetchHistory();
  }, []);

  const suggestions = [
  { label: "Factorial", value: "Factorial of a number up to n integers" },
  { label: "Prime Check", value: "Check whether a number is prime or not" },
  { label: "Palindrome", value: "Check whether a string or number is palindrome" },
  { label: "Fibonacci", value: "Generate Fibonacci series up to n terms" },
  { label: "Grade Calculator", value: "Student grade calculator based on marks" }
];
  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/";
  };
const deleteDocument = async (id) => {
  if (!window.confirm("Are you sure you want to delete?")) return;

  try {
    await API.delete(`/delete/${id}`);
    fetchHistory(); // refresh list
  } catch (err) {
    console.error("Delete error");
  }
};
const renameDocument = async (id, oldName) => {
  const newName = prompt("Enter new name", oldName);

  if (!newName) return;

  try {
    await API.put(`/rename/${id}`, { newName });
    fetchHistory();
  } catch (err) {
    console.error("Rename error");
  }
};
  const handleDrop = (e) => {
  e.preventDefault();
  e.stopPropagation(); 

  const file = e.dataTransfer.files[0];
  if (!file) return;

  setFileName(file.name);

  const reader = new FileReader();
  reader.onload = (event) => {
    setProblem(event.target.result);
  };

  reader.readAsText(file);
};

  const fetchHistory = async () => {
    try {
      const res = await API.get("/my-documents");
      setHistory(res.data);
    } catch {
      console.log("History load failed");
    }
  };
const filteredHistory = history.filter((doc) =>
  (doc.filename || doc.programTitle || "")
    .toLowerCase()
    .includes(search.toLowerCase())
);
  const generateTestcases = async () => {
    if (!problem.trim()) return;
    setAiSteps([]);

    setAiLoading(true);
    const steps = [
    "Reading program input...",
    "Analyzing variables...",
    "Detecting logic conditions...",
    "Generating boundary test cases...",
    "Validating expected outputs...",
    "Preparing documentation..."
  ];
  for (let i = 0; i < steps.length; i++) {
    await new Promise((r) => setTimeout(r, 700));
    setAiSteps((prev) => [...prev, steps[i]]);
  }
    try {
      const res = await API.post("/generate-testcases", {
  problem,
  type: inputMode
});
      setAsciiFlow(res.data.asciiFlow);

      const { id, filename, testCaseStats } = res.data;

      setGeneratedDoc({ id, filename });
      setTestCaseStats(testCaseStats || []);

      const status = { pass: 0, fail: 0, boundary: 0 };

      (testCaseStats || []).forEach((t) => {
        const s = t.status?.toLowerCase();
        if (s === "pass") status.pass++;
        else if (s === "fail") status.fail++;
        else if (s === "boundary") status.boundary++;
      });

      const total = status.pass + status.fail + status.boundary;

      const score = total
        ? Math.round(((status.pass + status.boundary) / total) * 100)
        : 0;

      setConfidence(score);

      fetchHistory();
    } catch (err) {
      console.error(err);
      alert("Error generating test cases");
    } finally {
      setAiLoading(false);
    }
  };
 const handleRefresh = () => {
  setProblem("");
  setTestCaseStats([]);
  setGeneratedDoc(null);
  setConfidence(0);
  setAiSteps([]);
  setAiLoading(false);
  setFlowchart("");
  setFileName(""); 
  if (fileRef.current) {
    fileRef.current.value = "";
  }
};
  const handleFileUpload = (event) => {
  const file = event.target.files[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = (e) => {
    setProblem(e.target.result);
  };

  reader.readAsText(file);
};

  const chartData = {
    labels: ["Pass", "Fail", "Boundary"],
    datasets: [
      {
        label: "Test Cases",
        data: [
  testCaseStats.filter((t) => t.status?.toLowerCase() === "pass").length,
  testCaseStats.filter((t) => t.status?.toLowerCase() === "fail").length,
  testCaseStats.filter((t) => t.status?.toLowerCase() === "boundary").length,
],
        backgroundColor: ["#22c55e", "#ef4444", "#facc15"],
      },
    ],
  };

  const downloadOldFile = async (id, filename) => {
    try {
      const res = await API.get(`/download/${id}`, {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(res.data);

      const link = document.createElement("a");
      link.href = url;
      link.download = filename || "testcases.docx";
      link.click();

      window.URL.revokeObjectURL(url);
    } catch {
      console.error("Download error");
    }
  };
  const getFileIcon = (fileName) => {
  if (!fileName) return "📄";

  const ext = fileName.split(".").pop().toLowerCase();

  switch (ext) {
    case "java":
      return "☕";
    case "py":
      return "🐍";
    case "cpp":
    case "c":
      return "💻";
    case "txt":
      return "📄";
    default:
      return "📁";
  }
};

  return (
    
  <div className={darkMode ? "dashboard dark" : "dashboard"}>

  {/* SIDEBAR */}
  <div className="sidebar">

    <div className="sidebar-top">
      <h2>AI Tester</h2>

      <button onClick={() => setDarkMode(!darkMode)}>
        {darkMode ? "Light Mode" : "Dark Mode"}
      </button>

      <button onClick={handleLogout}>Logout</button>
    </div>

    <div className="history-list">
      <input
        className="history-search"
        type="text"
        placeholder="Search documents..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <h3 className="history-title">Previous Documents</h3>

      {filteredHistory.map((doc) => (
        <div key={doc._id} className="history-card">

          <div>
            {doc.filename || doc.programTitle || "Generated Testcases"}
          </div>

          <small>
            {new Date(doc.createdAt).toLocaleString()}
          </small>

          <div className="history-actions">

  <button
    className="icon-btn download"
    onClick={() => downloadOldFile(doc._id, doc.filename)}
    title="Download"
  >
    ⬇
  </button>

  <button
    className="icon-btn rename"
    onClick={() =>
      renameDocument(doc._id, doc.programTitle || doc.filename)
    }
    title="Rename"
  >
    ✏
  </button>

  <button
    className="icon-btn delete"
    onClick={() => deleteDocument(doc._id)}
    title="Delete"
  >
    🗑
  </button>

</div>

        </div>
      ))}
    </div>

  </div>

  {/* MAIN AREA */}
  <div className="main">

      <h1>AI Test Case Generator</h1>
      

     <div className="editor-container">

  <div className="editor-header">
    <span>Program Input</span>
  </div>
  <div className="input-tabs">
  <button
    className={inputMode === "code" ? "active" : ""}
    onClick={() => setInputMode("code")}
  >
    Code Input
  </button>

  <button
    className={inputMode === "title" ? "active" : ""}
    onClick={() => setInputMode("title")}
  >
    Program Name
  </button>
</div>

  <div className="editor-box">
    {inputMode === "code" ? (
  <Editor
    height="400px"
    language="cpp"
    theme={darkMode ? "vs-dark" : "light"}
    value={problem}
    onChange={(v) => setProblem(v || "")}
  />
) : (
  <div className="program-input-card">

  <div className="input-header">
    <span>✨ Enter Program Name</span>
  </div>

  <div className="input-wrapper">
    <input
      type="text"
      placeholder="e.g. Factorial, Prime Number, Student Grade"
      value={problem}
      onChange={(e) => setProblem(e.target.value)}
    />
  </div>

  <div className="suggestions">
  {suggestions.map((item, index) => (
    <span
      key={index}
      className="chip"
      onClick={() => setProblem(item.value)}   // ✅ send correct value
    >
      {item.label}   {/* UI display */}
    </span>
  ))}
</div>

</div>
)}
  </div>

</div>
<div className="file-upload-wrapper">

  {/* Hidden Input (only for click) */}
  <input
    type="file"
    ref={fileRef}
    accept=".c,.cpp,.java,.py,.txt"
    onChange={handleFileUpload}
    hidden
    id="fileUpload"
  />

  {/* Visible Upload Box (drag works here) */}
  <label
    htmlFor="fileUpload"
    className={`file-upload-box ${dragActive ? "drag-active" : ""}`}
    onDragOver={(e) => {
      e.preventDefault();
      setDragActive(true);
    }}
   onDragLeave={(e) => {
  e.preventDefault();
  setDragActive(false);
}}
    onDrop={(e) => {
      handleDrop(e);
      setDragActive(false);
    }}
  >
    <div className="upload-content">
      <div className="upload-icon">📂</div>

      <p>
        <strong>Click to upload</strong> or drag & drop
      </p>

      <span className="file-types">
        Supported: .c, .cpp, .java, .py, .txt
      </span>
    </div>
  </label>
  {fileName && (
  <div className="file-info">
    <span className="file-icon">
      {getFileIcon(fileName)}
    </span>
    <span className="file-text">
      {fileName}
    </span>
  </div>
)}

</div>

<div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
  <button className="generate-btn" onClick={generateTestcases}>
    Generate Test Cases
  </button>

  <button
    className="refresh-btn"
    onClick={handleRefresh}
  >
    Refresh
  </button>
</div>



     {aiLoading && (
  <div className="ai-loader">
    <div className="spinner"></div>
    <p>Analyzing program and generating intelligent test cases...</p>
  </div>
)}
{aiSteps.length > 0 && (
  <div className="ai-thinking">
    <h3>AI Analysis</h3>

    {aiSteps.map((step, index) => (
      <div key={index} className="ai-step">
        ✔ {step}
      </div>
    ))}
  </div>
)}

      {generatedDoc && (
        <button
          className="download-btn"
          onClick={() =>
            downloadOldFile(generatedDoc.id, generatedDoc.filename)
          }
        >
          Download Document
        </button>
      )}
      {testCaseStats.length > 0 && (
<div className="stats">

  <div className="stat-card">
    <h3>{testCaseStats.length}</h3>
    <p>Total Test Cases</p>
  </div>

  <div className="stat-card pass">
    <h3>{testCaseStats.filter(t => t.status?.toLowerCase() === "pass").length}</h3>
    <p>Passed</p>
  </div>

  <div className="stat-card fail">
    <h3>{testCaseStats.filter(t => t.status?.toLowerCase() === "fail").length}</h3>
    <p>Failed</p>
  </div>

</div>
)}

      {testCaseStats.length > 0 && (
  <div className="chart-area">

    {/* Chart Section */}
    <div className="chart-container">
      <Pie
        data={chartData}
        options={{
          responsive: true,
          maintainAspectRatio: false
        }}
      />

      <div className="confidence-bar">
        <div
          className="confidence-fill"
          style={{ width: `${confidence}%` }}
        ></div>
      </div>
    </div>

   <div className="flowchart-container">
  <h3>Program Flowchart</h3>
  <button
  onClick={() => navigator.clipboard.writeText(asciiFlow)}
  className="copy-btn"
>
  Copy Flowchart
</button>

  <div className="ascii-box">
    <pre>{asciiFlow || "No flowchart generated"}</pre>
  </div>
</div>

  </div>
)}
    </div>

  </div>
);
}

export default TestcaseGenerator;