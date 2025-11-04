const express = require('express');
const { db } = require('../firebase');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Protect all institute routes
router.use(authenticateToken, authorizeRoles('institute'));

// Get institute profile
router.get('/profile', async (req, res) => {
  try {
    const instituteDoc = await db.collection('institutions').doc(req.user.id).get();
    if (!instituteDoc.exists) {
      return res.status(404).json({ message: 'Institute not found' });
    }
    res.json({ id: instituteDoc.id, ...instituteDoc.data() });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update institute profile
router.put('/profile', async (req, res) => {
  try {
    await db.collection('institutions').doc(req.user.id).update(req.body);
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add faculty
router.post('/faculties', async (req, res) => {
  try {
    const facultyRef = db.collection('faculties').doc();
    await facultyRef.set({
      id: facultyRef.id,
      instituteId: req.user.id,
      ...req.body,
      createdAt: new Date()
    });
    res.status(201).json({ id: facultyRef.id, message: 'Faculty added successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get faculties
router.get('/faculties', async (req, res) => {
  try {
    const facultiesSnapshot = await db.collection('faculties').where('instituteId', '==', req.user.id).get();
    const faculties = facultiesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(faculties);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add course
router.post('/courses', async (req, res) => {
  try {
    const courseRef = db.collection('courses').doc();
    await courseRef.set({
      id: courseRef.id,
      instituteId: req.user.id,
      ...req.body,
      createdAt: new Date()
    });
    res.status(201).json({ id: courseRef.id, message: 'Course added successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get courses
router.get('/courses', async (req, res) => {
  try {
    const coursesSnapshot = await db.collection('courses').where('instituteId', '==', req.user.id).get();
    const courses = coursesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get applications
router.get('/applications', async (req, res) => {
  try {
    const applicationsSnapshot = await db.collection('applications')
      .where('instituteId', '==', req.user.id)
      .get();
    const applications = applicationsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update application status
router.put('/applications/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    await db.collection('applications').doc(req.params.id).update({ status });
    res.json({ message: 'Application status updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Publish admissions
router.post('/admissions/publish', async (req, res) => {
  try {
    const { admissionResults } = req.body;
    const batch = db.batch();

    admissionResults.forEach(result => {
      const ref = db.collection('admissions').doc();
      batch.set(ref, {
        id: ref.id,
        instituteId: req.user.id,
        ...result,
        publishedAt: new Date()
      });
    });

    await batch.commit();
    res.json({ message: 'Admissions published successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
