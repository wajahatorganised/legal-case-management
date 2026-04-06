const express = require('express');
const router = express.Router();
const Client = require('../models/Client');
const Case = require('../models/Case');
const { protect } = require('../middleware/auth');

router.use(protect);

// GET /api/clients
router.get('/', async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const query = {};
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } }
    ];
    if (req.user.role === 'lawyer') query.assignedLawyer = req.user._id;
    const clients = await Client.find(query)
      .populate('assignedLawyer', 'name email')
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));
    const total = await Client.countDocuments(query);
    res.json({ clients, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/clients/:id
router.get('/:id', async (req, res) => {
  try {
    const client = await Client.findById(req.params.id).populate('assignedLawyer', 'name email');
    if (!client) return res.status(404).json({ message: 'Client not found' });
    const cases = await Case.find({ client: req.params.id })
      .populate('assignedLawyer', 'name email')
      .select('caseNumber title status priority type createdAt');
    res.json({ client, cases });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/clients
router.post('/', async (req, res) => {
  try {
    const client = await Client.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json(client);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/clients/:id
router.put('/:id', async (req, res) => {
  try {
    const client = await Client.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!client) return res.status(404).json({ message: 'Client not found' });
    res.json(client);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/clients/:id
router.delete('/:id', async (req, res) => {
  try {
    const client = await Client.findByIdAndDelete(req.params.id);
    if (!client) return res.status(404).json({ message: 'Client not found' });
    res.json({ message: 'Client deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
