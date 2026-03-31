const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },

  program: String,

  filename: String,        // ⭐ add this
  programTitle: String,    // ⭐ add this

  sections: Object,
  testCaseStats: Array,
  chartType: String,

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Document", documentSchema);