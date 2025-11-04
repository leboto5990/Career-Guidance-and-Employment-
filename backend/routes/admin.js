const express = require('express');
const { db } = require('../firebase');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Protect all admin routes
router.use(authenticateToken, authorizeRoles('admin'));

// Get all institutions
router.get('/institutions', async (req, res) => {
  try {
    const institutionsSnapshot = await db.collection('institutions').get();
    const institutions = institutionsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(institutions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add institution
router.post('/institutions', async (req, res) => {
  try {
    const institutionRef = db.collection('institutions').doc();
    await institutionRef.set({
      id: institutionRef.id,
      ...req.body,
      createdAt: new Date()
    });
    res.status(201).json({ id: institutionRef.id, message: 'Institution added successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update institution
router.put('/institutions/:id', async (req, res) => {
  try {
    await db.collection('institutions').doc(req.params.id).update(req.body);
    res.json({ message: 'Institution updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete institution
router.delete('/institutions/:id', async (req, res) => {
  try {
    await db.collection('institutions').doc(req.params.id).delete();
    res.json({ message: 'Institution deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all companies
router.get('/companies', async (req, res) => {
  try {
    const companiesSnapshot = await db.collection('companies').get();
    const companies = companiesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(companies);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Approve/suspend company
router.put('/companies/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    await db.collection('companies').doc(req.params.id).update({ status });
    res.json({ message: `Company ${status} successfully` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get system reports
router.get('/reports', async (req, res) => {
  try {
    const usersCount = (await db.collection('users').get()).size;
    const institutionsCount = (await db.collection('institutions').get()).size;
    const companiesCount = (await db.collection('companies').get()).size;
    const applicationsCount = (await db.collection('applications').get()).size;

    res.json({
      users: usersCount,
      institutions: institutionsCount,
      companies: companiesCount,
      applications: applicationsCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
