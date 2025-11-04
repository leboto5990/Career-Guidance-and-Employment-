const express = require('express');
const { db } = require('../firebase');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Protect all company routes
router.use(authenticateToken, authorizeRoles('company'));

// Get company profile
router.get('/profile', async (req, res) => {
  try {
    const companyDoc = await db.collection('companies').doc(req.user.id).get();
    if (!companyDoc.exists) {
      return res.status(404).json({ message: 'Company not found' });
    }
    res.json({ id: companyDoc.id, ...companyDoc.data() });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update company profile
router.put('/profile', async (req, res) => {
  try {
    await db.collection('companies').doc(req.user.id).update(req.body);
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Post job
router.post('/jobs', async (req, res) => {
  try {
    const jobRef = db.collection('jobs').doc();
    await jobRef.set({
      id: jobRef.id,
      companyId: req.user.id,
      ...req.body,
      postedAt: new Date()
    });
    res.status(201).json({ id: jobRef.id, message: 'Job posted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get my jobs
router.get('/jobs', async (req, res) => {
  try {
    const jobsSnapshot = await db.collection('jobs').where('companyId', '==', req.user.id).get();
    const jobs = jobsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get qualified applicants for a job
router.get('/jobs/:jobId/applicants', async (req, res) => {
  try {
    const jobId = req.params.jobId;

    // Get job details
    const jobDoc = await db.collection('jobs').doc(jobId).get();
    if (!jobDoc.exists) {
      return res.status(404).json({ message: 'Job not found' });
    }

    const job = jobDoc.data();

    // Get applicants for this job
    const applicationsSnapshot = await db.collection('jobApplications')
      .where('jobId', '==', jobId)
      .get();

    const applicants = [];

    for (const appDoc of applicationsSnapshot.docs) {
      const application = appDoc.data();
      const studentId = application.studentId;

      // Get student profile
      const studentDoc = await db.collection('students').doc(studentId).get();
      if (studentDoc.exists) {
        const student = studentDoc.data();

        // Get transcript
        const transcriptDoc = await db.collection('transcripts').doc(studentId).get();
        const transcript = transcriptDoc.exists ? transcriptDoc.data() : null;

        // Simple qualification check (can be enhanced)
        const isQualified = checkQualification(student, transcript, job);

        if (isQualified) {
          applicants.push({
            id: studentId,
            ...student,
            transcript: transcript,
            appliedAt: application.appliedAt
          });
        }
      }
    }

    res.json(applicants);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Helper function to check qualification
function checkQualification(student, transcript, job) {
  // Basic qualification check - can be enhanced based on requirements
  if (!transcript) return false;

  // Check if student has relevant qualifications
  // This is a simplified version - in real implementation, you'd have more complex logic
  return true; // For now, assume all applicants with transcripts are qualified
}

module.exports = router;
