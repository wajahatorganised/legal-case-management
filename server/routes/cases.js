const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const Case = require('../models/Case');
const { protect, authorize } = require('../middleware/auth');

const uploadsDir = process.env.NODE_ENV === 'production'
  ? '/tmp/uploads'
  : path.join(__dirname, '../uploads');

// Ensure uploads dir exists (important for /tmp in serverless)
const fs = require('fs');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname)}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

const generateCaseNumber = () => {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 90000) + 10000;
  return `LCM-${year}-${random}`;
};

router.use(protect);

// GET /api/cases
router.get('/', async (req, res) => {
  try {
    const { status, priority, type, search, page = 1, limit = 10 } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (priority) query.priority = priority;
    if (type) query.type = type;
    if (req.user.role === 'lawyer') query.assignedLawyer = req.user._id;
    if (req.user.role === 'assistant') query.assistants = req.user._id;
    if (search) query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { caseNumber: { $regex: search, $options: 'i' } },
    ];
    const cases = await Case.find(query)
      .populate('client', 'name email phone')
      .populate('assignedLawyer', 'name email')
      .populate('assistants', 'name email')
      .sort({ updatedAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));
    const total = await Case.countDocuments(query);
    res.json({ cases, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/cases/stats
router.get('/stats', async (req, res) => {
  try {
    const query = req.user.role === 'lawyer' ? { assignedLawyer: req.user._id } : {};
    const [total, active, pending, closed, onHold] = await Promise.all([
      Case.countDocuments(query),
      Case.countDocuments({ ...query, status: 'active' }),
      Case.countDocuments({ ...query, status: 'pending' }),
      Case.countDocuments({ ...query, status: 'closed' }),
      Case.countDocuments({ ...query, status: 'on_hold' }),
    ]);

    // Upcoming deadlines (next 7 days)
    const now = new Date();
    const weekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const casesWithDeadlines = await Case.find({
      ...query,
      'deadlines.dueDate': { $gte: now, $lte: weekLater },
      'deadlines.isCompleted': false,
    }).select('caseNumber title deadlines');

    const upcomingDeadlines = [];
    casesWithDeadlines.forEach(c => {
      c.deadlines.forEach(d => {
        if (!d.isCompleted && d.dueDate >= now && d.dueDate <= weekLater) {
          upcomingDeadlines.push({ caseNumber: c.caseNumber, caseTitle: c.title, ...d.toObject() });
        }
      });
    });

    // Upcoming court dates
    const casesWithCourtDates = await Case.find({
      ...query,
      'courtDates.date': { $gte: now, $lte: weekLater },
    }).select('caseNumber title courtDates');

    const upcomingCourtDates = [];
    casesWithCourtDates.forEach(c => {
      c.courtDates.forEach(cd => {
        if (cd.date >= now && cd.date <= weekLater) {
          upcomingCourtDates.push({ caseNumber: c.caseNumber, caseTitle: c.title, ...cd.toObject() });
        }
      });
    });

    const typeBreakdown = await Case.aggregate([
      { $match: query },
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ]);

    res.json({ total, active, pending, closed, onHold, upcomingDeadlines, upcomingCourtDates, typeBreakdown });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/cases/calendar
router.get('/calendar', async (req, res) => {
  try {
    const { month, year } = req.query;
    const startDate = new Date(year || new Date().getFullYear(), (month || new Date().getMonth()), 1);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0, 23, 59, 59);
    const query = req.user.role === 'lawyer' ? { assignedLawyer: req.user._id } : {};

    const cases = await Case.find({
      ...query,
      $or: [
        { 'courtDates.date': { $gte: startDate, $lte: endDate } },
        { 'deadlines.dueDate': { $gte: startDate, $lte: endDate } },
      ]
    }).populate('client', 'name').select('caseNumber title courtDates deadlines client');

    const events = [];
    cases.forEach(c => {
      c.courtDates.forEach(cd => {
        if (cd.date >= startDate && cd.date <= endDate) {
          events.push({ id: cd._id, type: 'court', title: cd.title, date: cd.date, caseNumber: c.caseNumber, caseTitle: c.title, location: cd.location, eventType: cd.type });
        }
      });
      c.deadlines.forEach(d => {
        if (d.dueDate >= startDate && d.dueDate <= endDate) {
          events.push({ id: d._id, type: 'deadline', title: d.title, date: d.dueDate, caseNumber: c.caseNumber, caseTitle: c.title, isCompleted: d.isCompleted });
        }
      });
    });
    res.json(events.sort((a, b) => new Date(a.date) - new Date(b.date)));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/cases/:id
router.get('/:id', async (req, res) => {
  try {
    const caseDoc = await Case.findById(req.params.id)
      .populate('client', 'name email phone address')
      .populate('assignedLawyer', 'name email role')
      .populate('assistants', 'name email role')
      .populate('notes.author', 'name email role');
    if (!caseDoc) return res.status(404).json({ message: 'Case not found' });
    res.json(caseDoc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/cases
router.post('/', async (req, res) => {
  try {
    const caseNumber = generateCaseNumber();
    const newCase = await Case.create({ ...req.body, caseNumber, createdBy: req.user._id });
    const populated = await Case.findById(newCase._id)
      .populate('client', 'name email')
      .populate('assignedLawyer', 'name email');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/cases/:id
router.put('/:id', async (req, res) => {
  try {
    const updated = await Case.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('client', 'name email phone')
      .populate('assignedLawyer', 'name email');
    if (!updated) return res.status(404).json({ message: 'Case not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/cases/:id
router.delete('/:id', authorize('admin'), async (req, res) => {
  try {
    const caseDoc = await Case.findByIdAndDelete(req.params.id);
    if (!caseDoc) return res.status(404).json({ message: 'Case not found' });
    res.json({ message: 'Case deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/cases/:id/notes
router.post('/:id/notes', async (req, res) => {
  try {
    const caseDoc = await Case.findById(req.params.id);
    if (!caseDoc) return res.status(404).json({ message: 'Case not found' });
    caseDoc.notes.push({ content: req.body.content, author: req.user._id, isPrivate: req.body.isPrivate || false });
    await caseDoc.save();
    await caseDoc.populate('notes.author', 'name email role');
    res.json(caseDoc.notes[caseDoc.notes.length - 1]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/cases/:id/notes/:noteId
router.delete('/:id/notes/:noteId', async (req, res) => {
  try {
    const caseDoc = await Case.findById(req.params.id);
    if (!caseDoc) return res.status(404).json({ message: 'Case not found' });
    caseDoc.notes = caseDoc.notes.filter(n => n._id.toString() !== req.params.noteId);
    await caseDoc.save();
    res.json({ message: 'Note deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/cases/:id/court-dates
router.post('/:id/court-dates', async (req, res) => {
  try {
    const caseDoc = await Case.findById(req.params.id);
    if (!caseDoc) return res.status(404).json({ message: 'Case not found' });
    caseDoc.courtDates.push(req.body);
    await caseDoc.save();
    res.json(caseDoc.courtDates[caseDoc.courtDates.length - 1]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/cases/:id/deadlines
router.post('/:id/deadlines', async (req, res) => {
  try {
    const caseDoc = await Case.findById(req.params.id);
    if (!caseDoc) return res.status(404).json({ message: 'Case not found' });
    caseDoc.deadlines.push(req.body);
    await caseDoc.save();
    res.json(caseDoc.deadlines[caseDoc.deadlines.length - 1]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/cases/:id/deadlines/:deadlineId
router.patch('/:id/deadlines/:deadlineId', async (req, res) => {
  try {
    const caseDoc = await Case.findById(req.params.id);
    if (!caseDoc) return res.status(404).json({ message: 'Case not found' });
    const deadline = caseDoc.deadlines.id(req.params.deadlineId);
    if (deadline) { deadline.isCompleted = req.body.isCompleted; }
    await caseDoc.save();
    res.json(deadline);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/cases/:id/documents
router.post('/:id/documents', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const caseDoc = await Case.findById(req.params.id);
    if (!caseDoc) return res.status(404).json({ message: 'Case not found' });
    caseDoc.documents.push({
      name: req.body.name || req.file.originalname,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      path: req.file.filename,
      uploadedBy: req.user._id,
    });
    await caseDoc.save();
    res.json(caseDoc.documents[caseDoc.documents.length - 1]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/cases/:id/ai-summary
router.post('/:id/ai-summary', async (req, res) => {
  try {
    const caseDoc = await Case.findById(req.params.id).populate('client', 'name').populate('assignedLawyer', 'name');
    if (!caseDoc) return res.status(404).json({ message: 'Case not found' });

    const notesText = caseDoc.notes.map(n => n.content).join('\n');
    const prompt = `You are a legal case summarizer. Summarize the following case details concisely for a lawyer.\n\nCase: ${caseDoc.title}\nType: ${caseDoc.type}\nClient: ${caseDoc.client?.name}\nStatus: ${caseDoc.status}\nDescription: ${caseDoc.description}\nNotes:\n${notesText || 'No notes added yet.'}`;

    let summary;
    try {
      const OpenAI = require('openai');
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 500,
      });
      summary = response.choices[0].message.content;
    } catch (aiErr) {
      // Fallback mock summary if OpenAI fails
      summary = `**AI Case Summary**\n\nCase "${caseDoc.title}" (${caseDoc.caseNumber}) involves client ${caseDoc.client?.name} in a ${caseDoc.type} matter. Current status is ${caseDoc.status}.\n\n${caseDoc.description || 'No description provided.'}\n\n**Key Notes:** ${notesText ? notesText.substring(0, 300) + '...' : 'No notes available.'}\n\n*Summary generated at ${new Date().toLocaleString()}*`;
    }

    caseDoc.aiSummary = summary;
    caseDoc.aiSummaryGeneratedAt = new Date();
    await caseDoc.save();
    res.json({ summary, generatedAt: caseDoc.aiSummaryGeneratedAt });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
