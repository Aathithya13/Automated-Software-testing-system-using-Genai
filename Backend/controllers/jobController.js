import Job from '../models/Job.js';
import { v4 as uuidv4 } from 'uuid';
import { callLLMForTestcases, callLLMForDoc, renderMarkdownToPDF, renderMermaidToPNG } from '../services/genService.js';

export async function createJob(req,res){
  const { problemText, language='python' } = req.body;
  const jobId = uuidv4();
  const job = await Job.create({ jobId, problemText, language, status: 'processing' });

  try {
    // 1) Ask LLM for JSON testcases
    const testcaseJson = await callLLMForTestcases(problemText, language);

    // 2) Ask LLM for Markdown doc (includes mermaid)
    const markdown = await callLLMForDoc(problemText, testcaseJson, language);

    // 3) Extract mermaid blocks and render to PNG(s)
    const images = [];
    const mermaidBlocks = extractMermaid(markdown); // implement a small parser
    for(const [i, code] of mermaidBlocks.entries()){
      const imgUrl = await renderMermaidToPNG(code, `${jobId}_diagram_${i}.png`);
      images.push(imgUrl);
    }

    // 4) Replace placeholders → render PDF
    const pdfUrl = await renderMarkdownToPDF(markdown, images, `${jobId}.pdf`);

    // 5) Save results
    job.testcases = testcaseJson.cases;
    job.docUrl = pdfUrl;
    job.images = images;
    job.status = 'done';
    await job.save();

    return res.json({ ok:true, jobId, result: { docUrl: pdfUrl, images, testcases: testcaseJson }});
  } catch(err){
    console.error(err);
    job.status='failed';
    await job.save();
    return res.status(500).json({ ok:false, error: err.message });
  }
}

export async function getJob(req,res){
  const job = await Job.findOne({ jobId: req.params.jobId });
  if(!job) return res.status(404).json({ok:false});
  res.json({ok:true, job});
}
