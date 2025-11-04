import React, {useState, useEffect} from 'react';
import { postJob, getJobPosts } from '../../services/dbService';
import { useAuth } from '../../services/AuthContext';

export default function CompanyDashboard(){
  const { user, profile, logout } = useAuth();
  const [title,setTitle]=useState(''); const [minGPA,setMinGPA]=useState(0); const [certs,setCerts]=useState('');
  const [jobs,setJobs]=useState([]); const [msg,setMsg]=useState('');

  if (!user) {
    return <div>Please log in to access the company dashboard.</div>;
  }

  useEffect(()=>{ (async()=> setJobs(await getJobPosts()))(); }, []);

  async function createJob(e){ e.preventDefault();
    try{
      const job = {companyId: user?.uid || 'demo', title, minGPA: Number(minGPA), requiredCertificates: certs? certs.split(',').map(s=>s.trim()): [], createdAt: Date.now(), experienceYears: 0};
      await postJob(job);
      setMsg('Job posted and matching run');
      setJobs(await getJobPosts());
      setTitle(''); setMinGPA(0); setCerts('');
    }catch(err){ setMsg(err.message); }
  }

  return (
    <div className="dashboard-container">
      <h2 className="dashboard-header">Company Dashboard</h2>
      <p style={{textAlign: 'center', marginBottom: '20px'}}>Welcome, {profile?.name}!</p>

      <section className="dashboard-section">
        <h3>Post a New Job</h3>
        <form onSubmit={createJob} style={{marginBottom: '20px'}}>
          <div style={{marginBottom: '15px'}}>
            <label className="dashboard-label">Job Title</label>
            <input className="dashboard-input" value={title} onChange={e=>setTitle(e.target.value)} required />
          </div>
          <div style={{marginBottom: '15px'}}>
            <label className="dashboard-label">Minimum GPA</label>
            <input className="dashboard-input" type="number" value={minGPA} onChange={e=>setMinGPA(e.target.value)} />
          </div>
          <div style={{marginBottom: '15px'}}>
            <label className="dashboard-label">Required Certificates (comma-separated)</label>
            <input className="dashboard-input" value={certs} onChange={e=>setCerts(e.target.value)} />
          </div>
          <button type="submit" className="dashboard-button">Post Job</button>
        </form>
      </section>

      <section className="dashboard-section">
        <h3>Your Posted Jobs</h3>
        {jobs.length > 0 ? (
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Job Title</th>
                <th>Minimum GPA</th>
                <th>Matched Candidates</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map(j=> (
                <tr key={j.id}>
                  <td>{j.title}</td>
                  <td>{j.minGPA}</td>
                  <td>{(j.matchedCandidates||[]).length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No jobs posted yet.</p>
        )}
      </section>

      <p className={`dashboard-message ${msg.includes('error') || msg.includes('Error') ? 'error' : 'success'}`}>{msg}</p>
    </div>
  );
}
