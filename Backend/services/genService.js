import fs from 'fs/promises';
import path from 'path';
import axios from 'axios';
import puppeteer from 'puppeteer';

// ===== MOCK or REAL LLM: callLLMForTestcases =====
export async function callLLMForTestcases(problemText, language){
  // Replace this with a real API call to your LLM provider.
  // For example: axios.post(OPENAI_API_URL, {model, prompt, ...}, {headers: {Authorization}})
  // IMPORTANT: Use strict JSON-only prompts and validate parsing.
  const prompt = `You MUST output valid JSON. Problem: ${problemText}\nReturn { "title": "...", "cases": [...] }`;
  // mock response:
  const mock = {
    title: "Sample Problem",
    cases: [
      { id:'tc1', input: '1 2', expected_output:'3', type:'normal', difficulty:'easy', explanation:'sum'}
    ]
  };
  // In real code: parse model output, validate schema, throw if invalid.
  return mock;
}

// ===== LLM for Markdown doc =====
export async function callLLMForDoc(problemText, testcaseJson, language){
  const prompt = `Produce a complete markdown doc for this problem. Include a mermaid flowchart in a block like:
\`\`\`mermaid
flowchart TD
  A-->B
\`\`\`
Also include testcases as a table. Problem: ${problemText}`;
  // mock:
  const md = `# Sample Problem\n\nDescription...\n\n\`\`\`mermaid\nflowchart TD\n A[Input] --> B{Check}\n B --> C[Output]\n\`\`\`\n\n## Testcases\n|id|input|expected|explanation|\n|tc1|1 2|3|sum|\n`;
  return md;
}

// ===== renderMermaidToPNG (use mermaid-cli or headless browser) =====
export async function renderMermaidToPNG(mermaidCode, filename){
  // Simple approach: create HTML with Mermaid, open in Puppeteer, screenshot.
  const html = `
  <html><head>
    <script src="https://cdn.jsdelivr.net/npm/mermaid/dist/mermaid.min.js"></script>
  </head><body>
    <div class="mermaid">${mermaidCode}</div>
    <script>mermaid.initialize({startOnLoad:true});</script>
  </body></html>`;
  const tmpPath = `/tmp/${filename}.html`;
  await fs.writeFile(tmpPath, html);
  const browser = await puppeteer.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.goto(`file://${tmpPath}`, { waitUntil: 'networkidle0' });
  const element = await page.$('.mermaid');
  const pngPath = `/tmp/${filename}.png`;
  await element.screenshot({ path: pngPath });
  await browser.close();
  // In production: upload pngPath to S3 and return the public URL. For now return local path.
  return `file://${pngPath}`;
}

// ===== renderMarkdownToPDF =====
export async function renderMarkdownToPDF(markdown, images, filename){
  // Convert markdown to HTML (simple). You can use 'marked' or 'markdown-it' for rich rendering.
  const marked = (await import('marked')).marked;
  const htmlBody = marked(markdown);
  const html = `<html><body>${htmlBody}</body></html>`;
  const tmpHtml = `/tmp/${filename}.html`;
  const pdfPath = `/tmp/${filename}`;
  await fs.writeFile(tmpHtml, html);
  const browser = await puppeteer.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.goto(`file://${tmpHtml}`, { waitUntil: 'networkidle0' });
  await page.pdf({ path: pdfPath, format: 'A4' });
  await browser.close();
  return `file://${pdfPath}`; // or S3 URL
}
