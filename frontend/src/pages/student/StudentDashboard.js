import React, {useEffect, useState} from 'react';
import { getInstitutions, applyForCourse, getApplicationsForStudent } from '../../services/dbService';
import { useAuth } from '../../services/AuthContext';

export default function StudentDashboard(){
  const { user, profile, logout } = useAuth();
  const [institutions, setInstitutions] = useState([]);
  const [selectedInst, setSelectedInst] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState('');
  const [applications, setApplications] = useState([]);

  // Predefined list of available courses
  const availableCourses = [
    { id: 'bs-it', name: 'Bachelor of Science (Hons) in Information Technology' },
    { id: 'bs-se-mm', name: 'Bachelor of Science (Hons) in Software Engineering with Multimedia' },
    { id: 'ba-pc', name: 'Bachelor of Arts (Hons) in Professional Communication' },
    { id: 'ad-bm', name: 'Associate Degree in Business Management' },
    { id: 'ad-mkt', name: 'Associate Degree in Marketing' },
    { id: 'dip-it', name: 'Diploma in Information Technology' },
    { id: 'ad-fad', name: 'Associate Degree in Fashion and Apparel Design' }
  ];

  if (!user) {
    return <div>Please log in to access the student dashboard.</div>;
  }

  useEffect(()=>{ (async()=> setInstitutions(await getInstitutions()))(); if(user) (async()=> setApplications(await getApplicationsForStudent(user.uid)) )(); }, [user]);

  async function apply(e){ e.preventDefault();
    if(!user) { setMsg('Login first'); return; }
    try{
      await applyForCourse({studentId: user.uid, institutionId: selectedInst, courseId: selectedCourse, score: Number(score), certificates: profile?.certificates || []});
      setMsg('Applied successfully');
      setApplications(await getApplicationsForStudent(user.uid));
    }catch(err){ setMsg(err.message); }
  }

  return (
    <div className="dashboard-container">
      <h2 className="dashboard-header">Student Dashboard</h2>
      <p style={{textAlign: 'center', marginBottom: '20px'}}>Welcome, {profile?.name}!</p>

      <section className="dashboard-section">
        <h3>Apply for Course</h3>
        <form onSubmit={apply} style={{marginBottom: '20px'}}>
          <div style={{marginBottom: '15px'}}>
            <label className="dashboard-label">Institution</label>
            <select className="dashboard-select" value={selectedInst} onChange={e=>setSelectedInst(e.target.value)}>
              <option value="">--select--</option>
              {institutions.map(i=> <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </div>
          <div style={{marginBottom: '15px'}}>
            <label className="dashboard-label">Course</label>
            <select className="dashboard-select" value={selectedCourse} onChange={e=>setSelectedCourse(e.target.value)}>
              <option value="">--select--</option>
              {availableCourses.map(c=> <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div style={{marginBottom: '15px'}}>
            <label className="dashboard-label">Academic Score (GPA 0-5)</label>
            <input className="dashboard-input" type="number" min="0" max="5" step="0.1" value={score} onChange={e=>setScore(e.target.value)} />
          </div>
          <button type="submit" className="dashboard-button">Apply</button>
        </form>
      </section>

      <section className="dashboard-section">
        <h3>Your Applications</h3>
        {applications.length > 0 ? (
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Course ID</th>
                <th>Institution ID</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {applications.map(a=> (
                <tr key={a.id}>
                  <td>{a.courseId}</td>
                  <td>{a.institutionId}</td>
                  <td>{a.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No applications yet.</p>
        )}
      </section>



      <p className={`dashboard-message ${msg.includes('error') || msg.includes('Error') ? 'error' : 'success'}`}>{msg}</p>
    </div>
  );
}
