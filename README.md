# AI-Powered Automated Software Testing System

An AI-assisted web application that analyzes source code or a program description and generates structured software-testing documentation, including test cases, boundary and invalid-input scenarios, a program-flow diagram, and a downloadable Word report.

## Overview

The application helps users create test-case documentation without manually preparing every section. Users can either:

- Paste source code into the code editor.
- Enter a program name and let the local AI model generate a starting program.
- Upload a supported source or text file.

The backend sends the program through an AI analysis and report-generation workflow, stores the generated report in MongoDB, and returns test-case statistics to the React frontend.

## Key Features

- **Two input modes:** source-code input and program-name input.
- **File upload:** supports `.c`, `.cpp`, `.java`, `.py`, and `.txt` files.
- **AI-based program generation:** generates code from a program name using Qwen 2.5 Coder 7B through Ollama.
- **Program analysis:** extracts information such as language, inputs, data types, conditions, operations, possible outputs, edge cases, and invalid inputs.
- **Test-case report generation:** asks the model to produce a structured report with 10 test cases: 4 normal, 3 boundary, 2 negative/invalid, and 1 edge case.
- **Test-case summary:** displays pass, fail, and boundary statistics.
- **Visual reporting:** displays test-case statistics and an ASCII program-flow diagram.
- **Document export:** generates a downloadable `.docx` report containing the source program and report sections.
- **User accounts:** registration and login with password hashing and JWT authentication.
- **Document history:** lists previous reports and supports searching, downloading, renaming, and deleting them.
- **Dashboard controls:** includes dark mode and logout.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, Vite, JavaScript, SCSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Local LLM | Ollama with Qwen 2.5 Coder 7B |
| AI chart recommendation | OpenRouter API with GPT-4o mini |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| API communication | Axios |
| Code editor | Monaco Editor |
| Charts | Chart.js, react-chartjs-2 |
| Document generation | `docx` |
| Other libraries | React Router, Mermaid, html2canvas, jsPDF |

## AI Workflow

The main generation workflow is implemented in `Backend/app.js`.

1. **Receive input:** the backend receives the program source or program name and the selected input mode.
2. **Generate code when needed:** for program-name input, the backend sends a prompt to Ollama using `qwen2.5-coder:7b` and requests executable code only.
3. **Analyze the program:** a second prompt asks Qwen to return JSON describing the programming language, inputs, data types, conditions, operations, possible outputs, edge cases, and invalid inputs.
4. **Build the testing report:** the backend supplies the source code and parsed analysis to a detailed prompt that requests an 11-section software-testing report.
5. **Extract report data:** the backend splits the model response into sections and extracts test-case rows and statuses.
6. **Recommend a chart:** the backend sends the test summary to OpenRouter using `gpt-4o-mini` and requests a chart type in JSON. The current frontend renders a pie chart.
7. **Save and return:** the generated program, report sections, test-case statistics, and chart type are saved in MongoDB. The API returns the document ID, filename, statistics, chart type, and flow diagram text.

### Report sections

The generated report prompt requests:

1. Program Title
2. Programming Language Detected
3. Statement / Objective
4. Brief Description
5. Input Test Case Details (Table)
6. Steps to Reproduce
7. System Log Interpretation
8. Generated Test Case Summary
9. Diagram (ASCII Flow Diagram)
10. Suggestions / Improvements
11. Final Result (Pass / Fail)

> **Important:** AI-generated test cases and expected/actual results should be reviewed and executed against the program before being treated as verified test results. The report-generation prompt asks the model to produce these values; the application does not itself compile and execute the submitted program as part of the main workflow.

## Project Structure

```text
Genai/
├── Backend/
│   ├── app.js
│   ├── .env.example
│   ├── controllers/
│   │   └── jobController.js
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   ├── Document.js
│   │   ├── Job.js
│   │   └── User.js
│   ├── routes/
│   │   └── jobRoutes.js
│   └── services/
│       └── genService.js
└── frontend/
    ├── index.html
    ├── package.json
    └── src/
        ├── api.js
        ├── App.jsx
        ├── Components/
        └── styles/
```

The primary application flow is currently handled by `Backend/app.js`. The separate `jobController.js` and `genService.js` files contain a prototype job workflow with mock LLM responses; they are not the live generation path described above.

## Prerequisites

Install or configure the following before running the application:

- Node.js and npm
- MongoDB (local instance or MongoDB Atlas)
- Ollama
- The `qwen2.5-coder:7b` model downloaded in Ollama
- An OpenRouter API key for the chart-type recommendation step

## Setup and Installation

### 1. Clone the repository

```bash
git clone https://github.com/Aathithya13/Automated-Software-testing-system-using-Genai.git
cd Automated-Software-testing-system-using-Genai
```

The project folder should contain `Backend` and `frontend`.

### 2. Configure and start Ollama

Install Ollama, then download the model:

```bash
ollama pull qwen2.5-coder:7b
```

Make sure the Ollama service is running and its local API is available at:

```text
http://localhost:11434
```

The backend calls this local endpoint directly.

### 3. Configure the backend

Open a terminal in the `Backend` directory:

```bash
cd Backend
npm install
```

Create a `.env` file in the `Backend` directory. Use `.env.example` as a guide:

```env
PORT=4000
MONGO_URI=mongodb://127.0.0.1:27017/ai_testing
OPENROUTER_API_KEY=your_openrouter_api_key
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
```

Replace the example values with your own MongoDB connection string, OpenRouter API key, and a secure JWT secret. Do not commit `.env` or publish API keys and secrets.

Start the backend:

```bash
npm start
```

The backend runs on:

```text
http://localhost:4000
```

### 4. Configure and start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite in the terminal. The frontend API client is currently configured to call `http://localhost:4000`.

## Main API Endpoints

The backend runs on port `4000` by default.

| Method | Endpoint | Purpose | Authentication |
|---|---|---|---|
| `POST` | `/register` | Create a user account | No |
| `POST` | `/login` | Authenticate and receive a JWT | No |
| `POST` | `/generate-testcases` | Generate the AI testing report | Yes |
| `GET` | `/my-documents` | Get the logged-in user's reports | Yes |
| `GET` | `/download/:id` | Download a report as DOCX | Yes |
| `DELETE` | `/delete/:id` | Delete a saved report | Yes |
| `PUT` | `/rename/:id` | Rename a saved report | Yes |

For protected endpoints, send the token in the request header:

```text
Authorization: Bearer <your_jwt_token>
```

### Generate test cases request

`POST /generate-testcases`

Code input:

```json
{
  "problem": "Paste the program source code here",
  "type": "code"
}
```

Program-name input:

```json
{
  "problem": "Factorial of a number",
  "type": "title"
}
```

## Database

MongoDB is used to store user accounts and generated documents.

- **User:** stores the user's name, email, and hashed password.
- **Document:** stores the user ID, generated program, filename, program title, report sections, test-case statistics, chart type, and creation date.

## Security Notes

- Passwords are hashed using `bcryptjs`.
- Login returns a JWT that expires after one day in the current implementation.
- Protected routes verify the JWT and associate saved documents with the authenticated user.
- Keep `.env` out of version control. Never share MongoDB credentials, JWT secrets, or API keys.

## Current Scope and Limitations

- The main generation flow uses Ollama locally for Qwen-based code generation and analysis.
- OpenRouter is used for chart-type recommendation; the current UI displays a pie chart.
- The application generates test-case reports from AI analysis. The main workflow does not compile or execute submitted programs to independently verify actual outputs.
- The report's pass/fail labels and expected/actual values are AI-generated and should be validated before being used as formal test evidence.
- The frontend API base URL is currently set to `http://localhost:4000` in `frontend/src/api.js`; update it when deploying to another environment.

## Future Enhancements

- Execute generated test cases in a secure sandbox to verify actual outputs.
- Add automated test execution and result comparison.
- Improve validation of structured LLM responses and handle malformed output more robustly.
- Add configurable backend and frontend environment settings.
- Add automated tests for API endpoints and report generation.

## Author

**Aathithya M**

GitHub: [Aathithya13](https://github.com/Aathithya13)

Repository: [Automated Software Testing System using GenAI](https://github.com/Aathithya13/Automated-Software-testing-system-using-Genai)
