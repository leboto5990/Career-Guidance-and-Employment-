const express = require('express');
const multer = require('multer');
const { db } = require('../firebase');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Protect all student routes
router.use(authenticateToken, authorizeRoles('student'));

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Get student profile
router.get('/profile', async (req, res) => {
  try {
    const studentDoc = await db.collection('students').doc(req.user.id).get();
    if (!studentDoc.exists) {
      return res.status(404).json({ message: 'Student profile not found' });
    }
    res.json({ id: studentDoc.id, ...studentDoc.data() });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update student profile
router.put('/profile', async (req, res) => {
  try {
    await db.collection('students').doc(req.user.id).update(req.body);
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get available courses
router.get('/courses', async (req, res) => {
  try {
    const coursesSnapshot = await db.collection('courses').get();
    const courses = coursesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Apply for course
router.post('/applications', async (req, res) => {
  try {
    const { courseId, instituteId } = req.body;

    // Check if student already applied for this course
    const existingApplication = await db.collection('applications')
      .where('studentId', '==', req.user.id)
      .where('courseId', '==', courseId)
      .get();

    if (!existingApplication.empty) {
      return res.status(400).json({ message: 'Already applied for this course' });
    }

    // Check application limit per institution
    const institutionApplications = await db.collection('applications')
      .where('studentId', '==', req.user.id)
      .where('instituteId', '==', instituteId)
      .get();

    if (institutionApplications.size >= 2) {
      return res.status(400).json({ message: 'Maximum 2 applications per institution' });
    }

    const applicationRef = db.collection('applications').doc();
    await applicationRef.set({
      id: applicationRef.id,
      studentId: req.user.id,
      courseId,
      instituteId,
      status: 'pending',
      appliedAt: new Date()
    });

    res.status(201).json({ id: applicationRef.id, message: 'Application submitted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get my applications
router.get('/applications', async (req, res) => {
  try {
    const applicationsSnapshot = await db.collection('applications')
      .where('studentId', '==', req.user.id)
      .get();
    const applications = applicationsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get admission results
router.get('/admissions', async (req, res) => {
  try {
    const admissionsSnapshot = await db.collection('admissions')
      .where('studentId', '==', req.user.id)
      .get();
    const admissions = admissionsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(admissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Select admission (if admitted to multiple)
router.post('/admissions/select', async (req, res) => {
  try {
    const { admissionId } = req.body;

    // Get the selected admission
    const admissionDoc = await db.collection('admissions').doc(admissionId).get();
    if (!admissionDoc.exists) {
      return res.status(404).json({ message: 'Admission not found' });
    }

    const admission = admissionDoc.data();

    // Update selected admission
    await db.collection('admissions').doc(admissionId).update({ selected: true });

    // Remove from other admissions and move to waiting list
    const otherAdmissions = await db.collection('admissions')
      .where('studentId', '==', req.user.id)
      .where('selected', '!=', true)
      .get();

    const batch = db.batch();
    otherAdmissions.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    await batch.commit();

    res.json({ message: 'Admission selected successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Upload transcripts
router.post('/transcripts', upload.single('transcript'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    await db.collection('transcripts').doc(req.user.id).set({
      studentId: req.user.id,
      fileName: req.file.originalname,
      fileData: req.file.buffer,
      uploadedAt: new Date()
    });

    res.json({ message: 'Transcript uploaded successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get job postings
router.get('/jobs', async (req, res) => {
  try {
    const jobsSnapshot = await db.collection('jobs').get();
    const jobs = jobsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Apply for job
router.post('/job-applications', async (req, res) => {
  try {
    const { jobId } = req.body;

    const applicationRef = db.collection('jobApplications').doc();
    await applicationRef.set({
      id: applicationRef.id,
      studentId: req.user.id,
      jobId,
      appliedAt: new Date()
    });

    res.status(201).json({ id: applicationRef.id, message: 'Job application submitted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
