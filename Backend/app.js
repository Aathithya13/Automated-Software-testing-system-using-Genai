// app.js
const mongoose = require("mongoose");


const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const express = require("express");
const axios = require("axios");
const cors = require("cors");
const auth = require("./middleware/auth");
// Mongo model
const DocumentModel = require("./models/Document");
// docx library
const {
  Document: DocxDocument,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  WidthType,
  TextRun,
} = require("docx");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

/* --------------------
   Section Splitter
-------------------- */
function splitIntoSections(raw) {
  const sections = {};
  const text = raw.replace(/\r/g, "");

  const headingRegex = /^(\d{1,2}\.\s+.+)$/gm;
  const matches = [...text.matchAll(headingRegex)];

  if (!matches.length) {
    sections["2. Statement / Objective"] = text.trim();
    return sections;
  }

  for (let i = 0; i < matches.length; i++) {
    const heading = matches[i][1].trim();
    const startIdx = matches[i].index + heading.length;
    const endIdx =
      i + 1 < matches.length ? matches[i + 1].index : text.length;
    let content = text.slice(startIdx, endIdx).trim();
    sections[heading] = content;
  }

  const REQUIRED_SECTIONS = [
  "1. Program Title",
  "2. Programming Language Detected",
  "3. Statement / Objective",
  "4. Brief Description",
  "5. Input Test Case Details (Table)",
  "6. Steps to Reproduce",
  "7. System Log Interpretation",
  "8. Generated Test Case Summary",
  "9. Diagram (ASCII Flow Diagram)",
  "10. Suggestions / Improvements",
  "11. Final Result (Pass / Fail)",
];

  for (const sec of REQUIRED_SECTIONS) {
    if (!sections[sec] || !sections[sec].trim()) {
      sections[sec] =
        "This section provides relevant details required for the test case documentation.";
    }
  }

  return sections;
}

/* --------------------
   Parse Markdown Table
-------------------- */
function parseMarkdownTable(lines) {
  const tableLines = lines
    .map((l) => l.trim())
    .filter((l) => l.startsWith("|") && l.endsWith("|"));

  if (tableLines.length < 2) return null;

  const header = tableLines[0]
    .slice(1, -1)
    .split("|")
    .map((h) => h.trim());

  const rows = tableLines
    .slice(2)
    .map((l) => l.slice(1, -1).split("|").map((c) => c.trim()));

  return { header, rows };
}

/* --------------------
   Extract Test Case Stats
-------------------- */
function extractTestCaseStats(sections) {

  const tableKey = Object.keys(sections).find((key) =>
    key.toLowerCase().includes("test case")
  );

  const tableContent = tableKey ? sections[tableKey] : "";

  if (!tableContent) return [];

  const lines = tableContent.split("\n");
  const parsed = parseMarkdownTable(lines);
  if (!parsed) return [];

  return parsed.rows.map((row, index) => {
    const rawStatus = (row[4] || "").toLowerCase();

    let status = "fail";
    if (rawStatus.includes("boundary")) status = "boundary";
    else if (rawStatus.includes("pass")) status = "pass";

    return {
      id: index + 1,
      input: row[1] || "",
      expected: row[2] || "",
      actual: row[3] || "",
      status,
    };
  });
}


/* --------------------
   Build DOCX
-------------------- */
function buildDocChildrenFromSections(sections, problemStatement) {
  const children = [];

  if (problemStatement?.trim()) {
  children.push(
    new Paragraph({
      children: [new TextRun({ text: "Program Source Code:", bold: true })],
    })
  );
  problemStatement.split("\n").forEach((line) => {
  children.push(
    new Paragraph({
      shading: { fill: "F2F2F2" }, // optional grey background
      children: [
        new TextRun({
          text: line,
          font: "Courier New", // keeps code formatting
        }),
      ],
    })
  );
});
  children.push(new Paragraph(""));
}

  for (const heading of Object.keys(sections)) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: heading, bold: true })],
      })
    );

    const content = sections[heading];

    if (heading === "5. Input Test Case Details (Table)") {
      const lines = content.split("\n");
      const parsed = parseMarkdownTable(lines);
      if (!parsed) {
        children.push(new Paragraph(content));
        continue;
      }

      const headerRow = new TableRow({
        children: parsed.header.map(
          (h) =>
            new TableCell({
              children: [
                new Paragraph({
                  children: [new TextRun({ text: h, bold: true })],
                }),
              ],
              width: { size: 20, type: WidthType.PERCENTAGE },
            })
        ),
      });

      const dataRows = parsed.rows.map(
        (row) =>
          new TableRow({
            children: row.map(
              (cell) =>
                new TableCell({
                  children: [new Paragraph(cell)],
                  width: { size: 20, type: WidthType.PERCENTAGE },
                })
            ),
          })
      );

      children.push(
        new Table({
          rows: [headerRow, ...dataRows],
          width: { size: 100, type: WidthType.PERCENTAGE },
        })
      );
      children.push(new Paragraph(""));
      continue;
    }

    content.split("\n").forEach((line) => {
      if (line.trim()) children.push(new Paragraph(line));
    });

    children.push(new Paragraph(""));
  }

  return children;
}

/* --------------------
   API Endpoint
-------------------- */
app.post("/generate-testcases", auth, async (req, res) => {
  const { problem, type } = req.body;

  if (!problem?.trim()) {
    return res.status(400).json({ error: "Problem statement is required." });
  }

  try {
    let generatedCode = problem;

if (type === "title") {

  const codePrompt = `
Generate a complete working program.

Program Name:
${problem.trim()}

Rules:
• Output ONLY code
• No explanation
• No comments
• Must be executable
`;

  const codeResp = await axios.post(
    "http://localhost:11434/api/generate",
    {
      model: "qwen2.5-coder:7b",
      prompt: codePrompt,
      stream: false,
      options: {
        temperature: 0.2,
        num_predict: 1800
      }
    }
  );

  generatedCode = codeResp.data.response.trim();

  if (!generatedCode || generatedCode.length < 20) {
    return res.status(500).json({ error: "Code generation failed" });
  }
}

    /* ----------------- AI Prompt ----------------- */
const analysisPrompt = `
Analyze the program and extract testing information.

Return ONLY valid JSON.

Do NOT include explanations.

Format:

{
 "language":"",
 "inputs":[],
 "data_types":[],
 "conditions":[],
 "operations":[],
 "possible_outputs":[],
 "edge_cases":[],
 "invalid_inputs":[]
}

Program:
${generatedCode}
`;

const analysisResp = await axios.post(
  "http://localhost:11434/api/generate",
  {
    model: "qwen2.5-coder:7b",
    prompt: analysisPrompt,
    stream: false,
    options: {
      temperature: 0.1,
      num_predict: 1800
    }
  }
);
function safeJSONParse(text) {
  try {
    const cleaned = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();
    return JSON.parse(cleaned);
  } catch (err) {
    console.log("JSON parse failed");
    return {};
  }
}

let analysisJSON = safeJSONParse(analysisResp.data.response);
let finalPrompt = "";

  finalPrompt =` You are an expert Software Testing Assistant.

Your task is to analyze the PROGRAM SOURCE CODE and generate a structured Software Testing Report.

-----------------------------------------------------
PROGRAM ANALYSIS PHASE

Step 1: Identify
• Input variables
• Data types
• Conditional statements
• Loops
• Calculations or operations

Step 2: Determine logical test scenarios
• Valid inputs
• Boundary values
• Edge cases
• Invalid inputs
• Overflow or limits

Step 3: Generate test cases that cover the identified scenarios.

-----------------------------------------------------

IMPORTANT RULES (STRICT)

• Follow the section structure EXACTLY from 1 to 11.
• Generate EACH section ONLY ONCE.
• NEVER repeat the template.
• NEVER generate placeholder text.
• NEVER write sentences like "This section provides relevant details".
• DO NOT include explanations outside the sections.
• DO NOT use code blocks anywhere.
• STOP immediately after section 11.
• DO NOT print the template again.

-----------------------------------------------------

REQUIRED OUTPUT FORMAT

1. Program Title
Write a clear title describing the functionality of the program.

2. Programming Language Detected
Clearly state the detected programming language (C, C++, Java, Python, JavaScript, etc.).

3. Statement / Objective
Explain the main objective of the program in 2–3 sentences.

4. Brief Description
Describe how the program works internally in 2–3 sentences.

-----------------------------------------------------

5. Input Test Case Details (Table)

Generate EXACTLY 10 test cases.

Distribution requirements:

• 4 Normal test cases  
• 3 Boundary test cases  
• 2 Negative / Invalid test cases  
• 1 Edge case  

Use EXACTLY this table structure:

| Test Case ID | Description | Expected Result | Actual Result | Status |
|--------------|-------------|-----------------|---------------|--------|

Rules:

• Test Case IDs must be TC1 to TC10
• Status must be ONLY Pass or Fail
• Status must NEVER be empty
• Boundary tests must check minimum and maximum values
• Negative tests must include invalid or unexpected inputs
• Expected Result and Actual Result must be logically consistent
• Fail should appear only if the program does not properly handle a scenario

-----------------------------------------------------

6. Steps to Reproduce

Provide 3–5 clear steps to compile and execute the program and run the test.

-----------------------------------------------------

7. System Log Interpretation

Explain how the program processes input and produces output.

-----------------------------------------------------

8. Generated Test Case Summary

Summarize the outcome of the generated test cases in 2–3 sentences.

-----------------------------------------------------

9. Diagram (ASCII Flow Diagram)

Generate a simple ASCII flow diagram representing the real program logic.

Example format:

Start
  |
Read Input
  |
Check Condition
 /      \\
Yes      No
 |        |
Output A  Output B
  |
 End

The diagram must reflect the actual program flow.

-----------------------------------------------------

10. Suggestions / Improvements

Provide 2–3 realistic improvements such as:
• Input validation
• Error handling
• Performance improvement
• Better user interaction

-----------------------------------------------------

11. Final Result (Pass / Fail)

Evaluate the overall program correctness.

Rules:
• If the program works correctly for valid inputs → Pass
• If the program logic is incorrect → Fail
• Invalid input handling alone should NOT mark the program as Fail

-----------------------------------------------------

IMPORTANT FINAL RULE (CRITICAL)

• After writing "11. Final Result (Pass / Fail)", STOP immediately.
• DO NOT repeat sections again.
• DO NOT restart numbering.
• DO NOT generate any extra content.
• Output must end exactly after section 11.

-----------------------------------------------------

PROGRAM SOURCE CODE:
${generatedCode}

PROGRAM ANALYSIS:
${JSON.stringify(analysisJSON, null, 2)}
`;

    /* ----------------- Call Local AI (Ollama) ----------------- */

const aiResp = await axios.post(
  "http://localhost:11434/api/generate",
  {
    model: "qwen2.5-coder:7b",
    prompt: finalPrompt,
    stream: false,
    options: {
      temperature: 0.1,
      num_predict: 1800
    }
  }
);

const raw = aiResp.data.response;


/* ----------------- Process AI Output ----------------- */

const sections = splitIntoSections(raw);

const testCaseStats = extractTestCaseStats(sections);

    /* ----------------- Chart Type AI ----------------- */

    let chartType = "pie";
    const summaryKey = Object.keys(sections).find(key =>
  key.toLowerCase().includes("summary")
);

const summaryText = summaryKey ? sections[summaryKey] : "";

    try {

      const chartPrompt = `
Analyze this test summary and recommend best chart (pie, bar, line).

Return JSON only:

{"chartType":"pie"}

Summary:
${summaryText}
`;

      const chartResp = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: "Return JSON only" },
            { role: "user", content: chartPrompt },
          ],
          temperature: 0.1,
          max_tokens: 50,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          },
        }
      );

      const chartJSON = JSON.parse(
        chartResp.data.choices[0].message.content.trim()
      );

      chartType = chartJSON.chartType || "pie";

    } catch (err) {
      console.log("Chart AI failed → using pie");
    }

    /* ----------------- Extract Program Title ----------------- */

    let programTitle = "TestCases";

    const titleKey = Object.keys(sections).find((key) =>
      key.toLowerCase().includes("program title")
    );

    if (titleKey) {

      const sectionContent = sections[titleKey] || "";

      programTitle = sectionContent
        .split("\n")[0]
        .replace(/^\d+\.\s*/, "")
        .trim();
    }

    /* ----------------- Safe Filename ----------------- */

    const safeFileName = programTitle
      .replace(/[^a-zA-Z0-9-_ ]/g, "")
      .replace(/\s+/g, "_")
      .slice(0, 50);

    const fileName = `${safeFileName}.docx`;

    /* ----------------- Save to MongoDB ----------------- */

   const doc = await DocumentModel.create({
  userId: req.user.id,
  program: generatedCode,
  filename: fileName,
  programTitle,   // ⭐ ADD THIS
  sections,
  testCaseStats,
  chartType,
});

    console.log("Saved document:", fileName);
    const asciiKey = Object.keys(sections).find(key =>
  key.toLowerCase().includes("diagram")
);

let asciiFlow = asciiKey ? sections[asciiKey] : "";

/* ✅ CLEAN ASCII (ADD HERE) */
asciiFlow = asciiFlow
  .replace(/```/g, "")   // remove markdown code blocks
  .replace(/^\s*\n/gm, "") // remove empty lines
  .trim();
    

    /* ----------------- Return Result ----------------- */

    res.json({
  success: true,
  id: doc._id,
  filename: fileName,
  testCaseStats,
  chartType,
  asciiFlow
});

  } catch (err) {
    console.error("FULL ERROR:", err);

    res.status(500).json({
      error: "Test case generation failed.",
    });
  }
});
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  const hashed = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password: hashed,
  });

  res.json({ message: "User created" });
});
app.post("/login", async (req, res) => {
  console.log("Incoming:", req.body);

  const { email, password } = req.body;

  const user = await User.findOne({ email });
  console.log("User from DB:", user);

  if (!user) {
    console.log("❌ User not found");
    return res.status(400).json({ message: "User not found" });
  }

  const valid = await bcrypt.compare(password, user.password);
  console.log("Password valid:", valid);

  if (!valid) {
    console.log("❌ Wrong password");
    return res.status(400).json({ message: "Wrong password" });
  }

  const token = jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );

  console.log("✅ Login success");
  res.json({ token });
});
app.get("/my-documents", auth, async (req, res) => {
  const docs = await DocumentModel.find({ userId: req.user.id })
    .sort({ createdAt: -1 });

  res.json(docs);
});
app.get("/download/:id", auth, async (req, res) => {
  try {
    const docData = await DocumentModel.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!docData) {
      return res.status(404).json({ message: "Document not found" });
    }

    const children = buildDocChildrenFromSections(
      docData.sections,
      docData.program
    );

    const doc = new DocxDocument({
      sections: [{ children }],
    });

    const buffer = await Packer.toBuffer(doc);

    const safeFileName = (docData.filename || "testcases.docx")
      .replace(/[\r\n]/g, "")
      .replace(/[^a-zA-Z0-9._-]/g, "_");

    console.log("Downloading file:", safeFileName);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeFileName}"`
    );

    res.setHeader("Cache-Control", "no-store");

    res.send(buffer);

  } catch (error) {
    console.error("Download error:", error);
    res.status(500).json({ message: "Download failed" });
  }
});

// DELETE DOCUMENT
app.delete("/delete/:id", auth, async (req, res) => {
  try {
    await DocumentModel.deleteOne({
      _id: req.params.id,
      userId: req.user.id
    });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Delete failed" });
  }
});
// RENAME DOCUMENT
app.put("/rename/:id", auth, async (req, res) => {
  const { newName } = req.body;

  try {
    const updated = await DocumentModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { programTitle: newName, filename: newName + ".docx" },
      { new: true }
    );

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Rename failed" });
  }
});

/* --------------------
   Server Start
-------------------- */
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected Successfully"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err));