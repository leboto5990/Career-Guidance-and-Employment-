import { db } from '../firebase';
import { collection, addDoc, doc, setDoc, getDoc, getDocs, query, where, updateDoc, increment, deleteDoc, writeBatch, runTransaction } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';

/*
Data model (Firestore collections):
- users (doc id = auth.uid) {role, name, email, extra...}
- institutions {name, profile, seatsByCourse: {courseId: seats, waiting: [uids]} }
- faculties {institutionId, name}
- courses {institutionId, facultyId, name, minScore, seats, admitted: [uids], waiting: [uids]}
- applications {id, studentId, courseId, institutionId, status: pending|admitted|rejected}
- job_posts {companyId, title, requirements, minGPA, requiredCertificates: [], experienceYears}
- transcripts: use storage (not implemented here)
*/

export async function createInstitution(data){
  const ref = await addDoc(collection(db, 'institutions'), data);
  return ref.id;
}

export async function createFaculty(institutionId, data){
  const ref = await addDoc(collection(db, 'faculties'), {...data, institutionId});
  return ref.id;
}

export async function createCourse(institutionId, facultyId, data){
  const ref = await addDoc(collection(db, 'courses'), {...data, institutionId, facultyId, admitted: [], waiting: []});
  return ref.id;
}

export async function getInstitutions(){
  const snap = await getDocs(collection(db, 'institutions'));
  return snap.docs.map(d=>({id:d.id, ...d.data()}));
}

export async function getCoursesByInstitution(institutionId){
  const q = query(collection(db, 'courses'), where('institutionId','==', institutionId));
  const snap = await getDocs(q);
  return snap.docs.map(d=>({id:d.id, ...d.data()}));
}

export async function applyForCourse({studentId, institutionId, courseId, score, certificates=[]}){
  // Business rules enforced here:
  // - Max 2 applications per institution per student
  // - Student must meet minScore & certificates
  // - Prevent duplicate application
  const appsQ = query(collection(db, 'applications'), where('studentId','==', studentId), where('institutionId','==', institutionId));
  const appsSnap = await getDocs(appsQ);
  if(appsSnap.size >= 2) throw new Error('You have reached max 2 applications for this institution.');

  const existingQ = query(collection(db,'applications'), where('studentId','==', studentId), where('courseId','==', courseId));
  const existingSnap = await getDocs(existingQ);
  if(!existingSnap.empty) throw new Error('You already applied for this course.');

  // Define hardcoded courses with their requirements (GPA scale 0-5)
  const hardcodedCourses = {
    'bs-it': { name: 'Bachelor of Science (Hons) in Information Technology', minScore: 3.0 },
    'bs-se-mm': { name: 'Bachelor of Science (Hons) in Software Engineering with Multimedia', minScore: 3.5 },
    'ba-pc': { name: 'Bachelor of Arts (Hons) in Professional Communication', minScore: 2.5 },
    'ad-bm': { name: 'Associate Degree in Business Management', minScore: 2.0 },
    'ad-mkt': { name: 'Associate Degree in Marketing', minScore: 2.0 },
    'dip-it': { name: 'Diploma in Information Technology', minScore: 1.5 },
    'ad-fad': { name: 'Associate Degree in Fashion and Apparel Design', minScore: 1.5 }
  };

  let course;
  if (hardcodedCourses[courseId]) {
    course = hardcodedCourses[courseId];
  } else {
    const courseSnap = await getDoc(doc(db,'courses',courseId));
    if(!courseSnap.exists()) throw new Error('Course not found.');
    course = courseSnap.data();
  }

  if(score < (course.minScore || 0)) throw new Error('Your academic score does not qualify for this course.');

  // check required certificates if any (only for database courses)
  if(course.requiredCertificates && course.requiredCertificates.length){
    for(const req of course.requiredCertificates){
      if(!certificates.includes(req)) throw new Error('Missing required certificate: ' + req);
    }
  }

  const id = uuidv4();
  await setDoc(doc(db,'applications',id), {
    id, studentId, institutionId, courseId, status: 'pending', appliedAt: Date.now(), score, certificates
  });
  // Log the application
  await logActivity(studentId, 'apply_for_course', {applicationId: id, courseId, institutionId, score, certificates});
  return id;
}

export async function publishAdmissionsForCourse(courseId, admittedStudentIds=[]){
  // Move candidates from pending to admitted based on selection.
  // Enforce single-admission across institutions — if a student already admitted elsewhere, skip them.
  await runTransaction(db, async (tx) => {
    const courseRef = doc(db,'courses',courseId);
    const courseSnap = await tx.get(courseRef);
    if(!courseSnap.exists()) throw new Error('Course missing');
    const course = courseSnap.data();
    const admitted = course.admitted || [];
    const waiting = course.waiting || [];
    // Add selected students to admitted list and update their applications
    for(const studentId of admittedStudentIds){
      // Check if student has an 'admitted' flag elsewhere
      const appsQ = query(collection(db,'applications'), where('studentId','==', studentId), where('status','==','admitted'));
      const appsSnap = await getDocs(appsQ);
      if(!appsSnap.empty){
        // Student already admitted elsewhere — skip
        continue;
      }
      // Update course doc: push to admitted
      admitted.push(studentId);
      // update application(s) for this student+course
      const appQ = query(collection(db,'applications'), where('studentId','==', studentId), where('courseId','==', courseId));
      const appSnap = await getDocs(appQ);
      appSnap.forEach(d => {
        tx.update(doc(db,'applications',d.id), {status:'admitted'});
      });
      // Remove student applications to other institutions (per requirement) — set to rejected
      const otherAppsQ = query(collection(db,'applications'), where('studentId','==', studentId), where('status','==','pending'));
      const otherAppsSnap = await getDocs(otherAppsQ);
      otherAppsSnap.forEach(d => {
        if(d.data().courseId !== courseId){
          tx.update(doc(db,'applications',d.id), {status:'rejected'});
        }
      });
    }
    tx.update(courseRef, {admitted, waiting});
  });
  // Log the admissions publication
  await logActivity('system', 'publish_admissions', {courseId, admittedStudentIds});
  return true;
}

export async function postJob(job){
  const ref = await addDoc(collection(db,'job_posts'), job);
  // After creating a job, auto-run matching (simplified): find qualified students and tag them
  // Matching logic: score >= minGPA, has requiredCertificates, experienceYears >= required
  const snaps = await getDocs(collection(db,'users'));
  const candidates = [];
  snaps.forEach(snap => {
    const u = snap.data();
    if(u.role === 'student'){
      let ok = true;
      if(job.minGPA && (u.gpa || 0) < job.minGPA) ok = false;
      if(job.requiredCertificates && job.requiredCertificates.length){
        for(const rc of job.requiredCertificates){
          if(!(u.certificates || []).includes(rc)) ok = false;
        }
      }
      if(job.experienceYears && (u.experienceYears || 0) < job.experienceYears) ok = false;
      if(ok) candidates.push(snap.id);
    }
  });
  // Save matched candidate IDs on job post
  await updateDoc(doc(db,'job_posts',ref.id), {matchedCandidates: candidates});
  // Log the job posting
  await logActivity(job.companyId, 'post_job', {jobId: ref.id, title: job.title, minGPA: job.minGPA, requiredCertificates: job.requiredCertificates, matchedCandidates: candidates.length});
  return ref.id;
}

export async function getJobPosts(){
  const snap = await getDocs(collection(db,'job_posts'));
  return snap.docs.map(d=>({id:d.id, ...d.data()}));
}

export async function getApplicationsForStudent(studentId){
  const q = query(collection(db,'applications'), where('studentId','==', studentId));
  const snap = await getDocs(q);
  return snap.docs.map(d=>({id:d.id, ...d.data()}));
}

// Update functions
export async function updateInstitution(id, data){
  await updateDoc(doc(db, 'institutions', id), data);
}

export async function updateFaculty(id, data){
  await updateDoc(doc(db, 'faculties', id), data);
}

export async function updateCourse(id, data){
  await updateDoc(doc(db, 'courses', id), data);
}

// Delete functions
export async function deleteInstitution(id){
  await deleteDoc(doc(db, 'institutions', id));
}

export async function deleteFaculty(id){
  await deleteDoc(doc(db, 'faculties', id));
}

export async function deleteCourse(id){
  await deleteDoc(doc(db, 'courses', id));
}

// Additional getters for faculties
export async function getFacultiesByInstitution(institutionId){
  const q = query(collection(db, 'faculties'), where('institutionId','==', institutionId));
  const snap = await getDocs(q);
  return snap.docs.map(d=>({id:d.id, ...d.data()}));
}

// Activity logging
export async function logActivity(userId, action, details = {}){
  const activity = {
    userId,
    action,
    details,
    timestamp: new Date().toISOString()
  };
  const ref = await addDoc(collection(db, 'activities'), activity);
  return ref.id;
}

export async function getActivities(){
  const snap = await getDocs(collection(db, 'activities'));
  return snap.docs.map(d=>({id:d.id, ...d.data()}));
}

export async function deleteActivity(id){
  await deleteDoc(doc(db, 'activities', id));
}

