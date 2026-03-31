import mongoose from 'mongoose';

const TestcaseSchema = new mongoose.Schema({
  id: String,
  input: String,
  expected_output: String,
  type: String,
  difficulty: String,
  explanation: String
}, {_id:false});

const JobSchema = new mongoose.Schema({
  jobId: {type: String, unique: true},
  problemText: String,
  language: String,
  status: {type: String, default: 'pending'},
  testcases: [TestcaseSchema],
  docUrl: String,
  images: [String],
  createdAt: {type: Date, default: Date.now}
});

export default mongoose.model('Job', JobSchema);
