const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
  content: { type: String, required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isPrivate: { type: Boolean, default: false },
}, { timestamps: true });

const documentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  path: { type: String, required: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

const courtDateSchema = new mongoose.Schema({
  title: { type: String, required: true },
  date: { type: Date, required: true },
  time: { type: String, default: '' },
  location: { type: String, default: '' },
  type: { type: String, enum: ['hearing', 'trial', 'deposition', 'mediation', 'other'], default: 'hearing' },
  notes: { type: String, default: '' },
  isCompleted: { type: Boolean, default: false },
}, { timestamps: true });

const caseSchema = new mongoose.Schema({
  caseNumber: { type: String, required: true, unique: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  status: { type: String, enum: ['active', 'pending', 'closed', 'on_hold'], default: 'pending' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  type: {
    type: String,
    enum: ['civil', 'criminal', 'family', 'corporate', 'immigration', 'real_estate', 'employment', 'other'],
    default: 'civil'
  },
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  assignedLawyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assistants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  courtDates: [courtDateSchema],
  deadlines: [{
    title: { type: String, required: true },
    dueDate: { type: Date, required: true },
    description: { type: String, default: '' },
    isCompleted: { type: Boolean, default: false },
  }],
  notes: [noteSchema],
  documents: [documentSchema],
  aiSummary: { type: String, default: '' },
  aiSummaryGeneratedAt: { type: Date },
  opposingCounsel: { type: String, default: '' },
  judge: { type: String, default: '' },
  court: { type: String, default: '' },
  filingDate: { type: Date },
  closedDate: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

caseSchema.index({ status: 1 });
caseSchema.index({ assignedLawyer: 1 });

module.exports = mongoose.model('Case', caseSchema);
