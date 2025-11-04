import React, {useState, useEffect} from 'react';
import { createInstitution, createFaculty, createCourse, getInstitutions, getCoursesByInstitution, getFacultiesByInstitution, publishAdmissionsForCourse, updateInstitution, updateFaculty, updateCourse, deleteInstitution, deleteFaculty, deleteCourse, logActivity, getActivities, deleteActivity } from '../../services/dbService';
import { useAuth } from '../../services/AuthContext';

export default function AdminDashboard(){
  const { user, profile, logout } = useAuth();

  if (!user) {
    return <div>Please log in to access the admin dashboard.</div>;
  }
  const [name,setName]=useState(''); const [institutions,setInstitutions]=useState([]);
  const [selectedInst,setSelectedInst]=useState(''); const [facName,setFacName]=useState('');
  const [courseName,setCourseName]=useState(''); const [minScore,setMinScore]=useState(0);
  const [courses,setCourses]=useState([]); const [faculties,setFaculties]=useState([]); const [msg,setMsg]=useState('');
  const [editingInst, setEditingInst] = useState(null); const [editingFac, setEditingFac] = useState(null); const [editingCourse, setEditingCourse] = useState(null);
  const [activities, setActivities] = useState([]);

  if (!user) {
    return <div>Please log in to access the admin dashboard.</div>;
  }

  const defaultInstitutions = [
    {id: 'limkokwing', name: 'Limkokwing University of Creative Technology'},
    {id: 'nuls', name: 'National University of Lesotho'},
    {id: 'botho', name: 'Botho University'},
    {id: 'lesotho-college', name: 'Lesotho College of Education'}
  ];

  useEffect(()=>{ refresh(); loadActivities(); },[]);

  async function refresh(){
    try {
      const dbInstitutions = await getInstitutions();
      // Merge default institutions with database institutions, avoiding duplicates by id
      const merged = [...defaultInstitutions];
      dbInstitutions.forEach(dbInst => {
        if (!merged.find(inst => inst.id === dbInst.id)) {
          merged.push(dbInst);
        }
      });
      setInstitutions(merged);
    } catch (error) {
      // If database fails, use default institutions
      setInstitutions(defaultInstitutions);
      setMsg('Using default institutions. Database connection failed.');
    }
  }

  async function addInst(e){ e.preventDefault(); try{ const id = await createInstitution({name}); await logActivity(user.uid, 'create_institution', {institutionId: id, name}); setMsg('Institution created'); refresh(); setName(''); }catch(err){ setMsg(err.message);} }
  async function addFac(e){ e.preventDefault(); try{ const id = await createFaculty(selectedInst,{name:facName}); await logActivity(user.uid, 'create_faculty', {facultyId: id, name: facName, institutionId: selectedInst}); setMsg('Faculty created'); loadFaculties(); setFacName(''); }catch(err){ setMsg(err.message);} }
  async function addCourse(e){ e.preventDefault(); try{ const id = await createCourse(selectedInst, null, {name: courseName, minScore: Number(minScore), seats: 10, requiredCertificates: []}); await logActivity(user.uid, 'create_course', {courseId: id, name: courseName, institutionId: selectedInst, minScore: Number(minScore)}); setMsg('Course created'); loadCourses(); setCourseName(''); setMinScore(0); }catch(err){ setMsg(err.message);} }
  async function loadCourses(){ if(!selectedInst) return; setCourses(await getCoursesByInstitution(selectedInst)); }
  async function loadFaculties(){ if(!selectedInst) return; setFaculties(await getFacultiesByInstitution(selectedInst)); }
  async function publish(){ try{ if(courses.length===0){ setMsg('No courses'); return;} const courseId = courses[0].id; await publishAdmissionsForCourse(courseId, []); setMsg('Published admissions (demo)'); }catch(err){ setMsg(err.message);} }

  async function updateInst(id, newName){ try{ await updateInstitution(id, {name: newName}); await logActivity(user.uid, 'update_institution', {institutionId: id, newName}); setMsg('Institution updated'); refresh(); setEditingInst(null); }catch(err){ setMsg(err.message);} }
  async function updateFac(id, newName){ try{ await updateFaculty(id, {name: newName}); await logActivity(user.uid, 'update_faculty', {facultyId: id, newName}); setMsg('Faculty updated'); loadFaculties(); setEditingFac(null); }catch(err){ setMsg(err.message);} }
  async function updateCour(id, newData){ try{ await updateCourse(id, newData); await logActivity(user.uid, 'update_course', {courseId: id, newData}); setMsg('Course updated'); loadCourses(); setEditingCourse(null); }catch(err){ setMsg(err.message);} }

  async function deleteInst(id){ if(window.confirm('Delete institution?')){ try{ await deleteInstitution(id); await logActivity(user.uid, 'delete_institution', {institutionId: id}); setMsg('Institution deleted'); refresh(); }catch(err){ setMsg(err.message);} } }
  async function deleteFac(id){ if(window.confirm('Delete faculty?')){ try{ await deleteFaculty(id); await logActivity(user.uid, 'delete_faculty', {facultyId: id}); setMsg('Faculty deleted'); loadFaculties(); }catch(err){ setMsg(err.message);} } }
  async function deleteCour(id){ if(window.confirm('Delete course?')){ try{ await deleteCourse(id); await logActivity(user.uid, 'delete_course', {courseId: id}); setMsg('Course deleted'); loadCourses(); }catch(err){ setMsg(err.message);} } }

  async function deleteAct(id){ if(window.confirm('Delete activity log?')){ try{ await deleteActivity(id); setMsg('Activity deleted'); loadActivities(); }catch(err){ setMsg(err.message);} } }

  async function loadActivities(){
    try {
      const acts = await getActivities();
      setActivities(acts);
    } catch (err) {
      console.error('Failed to load activities:', err);
    }
  }

  const formatDetails = (action, details) => {
    switch(action) {
      case 'create_institution': return `Created institution: ${details.name}`;
      case 'update_institution': return `Updated institution ${details.institutionId} to: ${details.newName}`;
      case 'delete_institution': return `Deleted institution: ${details.institutionId}`;
      case 'create_faculty': return `Created faculty: ${details.name} in institution ${details.institutionId}`;
      case 'update_faculty': return `Updated faculty ${details.facultyId} to: ${details.newName}`;
      case 'delete_faculty': return `Deleted faculty: ${details.facultyId}`;
      case 'create_course': return `Created course: ${details.name} (min score: ${details.minScore}) in institution ${details.institutionId}`;
      case 'update_course': return `Updated course ${details.courseId}`;
      case 'delete_course': return `Deleted course: ${details.courseId}`;
      case 'publish_admissions': return `Published admissions for course: ${details.courseId}`;
      case 'apply_course': return `Applied for course: ${details.courseId}`;
      case 'post_job': return `Posted job: ${details.title}`;
      case 'login': return `Logged in`;
      case 'register': return `Registered as ${details.role}`;
      case 'logout': return `Logged out`;
      default: return JSON.stringify(details);
    }
  };

  return (
    <div className="dashboard-container">
      <h2 className="dashboard-header">Admin Dashboard</h2>
      <p style={{textAlign: 'center', marginBottom: '20px'}}>Welcome, {profile?.name}!</p>

      <section className="dashboard-section">
        <h3>Institutions</h3>
        <table className="dashboard-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {institutions.map(i=> (
              <tr key={i.id}>
                <td>
                  {editingInst === i.id ? (
                    <input className="dashboard-input" defaultValue={i.name} onBlur={e=>updateInst(i.id, e.target.value)} />
                  ) : i.name}
                </td>
          <td style={{display: 'flex', gap: '10px'}}>
            <button className="dashboard-button edit" onClick={()=>setEditingInst(i.id)}>Edit</button>
            <button className="dashboard-button delete" onClick={()=>deleteInst(i.id)}>Delete</button>
          </td>
              </tr>
            ))}
          </tbody>
        </table>
        <form className="dashboard-form" onSubmit={addInst} style={{marginTop: '20px'}}>
          <input className="dashboard-input" value={name} onChange={e=>setName(e.target.value)} placeholder="Institution Name" required />
          <button type="submit" className="dashboard-button">Create Institution</button>
        </form>
      </section>

      <section className="dashboard-section">
        <h3>Manage Selected Institution</h3>
        <div style={{marginBottom: '20px'}}>
          <label className="dashboard-label">Select Institution</label>
          <select className="dashboard-select" value={selectedInst} onChange={e=>{setSelectedInst(e.target.value); loadCourses(); loadFaculties();}}>
            <option value="">--select--</option>
            {institutions.map(i=> <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </div>

        <div style={{marginBottom: '20px'}}>
          <h4>Add Faculty</h4>
          <form className="dashboard-form" onSubmit={addFac}>
            <input className="dashboard-input" value={facName} onChange={e=>setFacName(e.target.value)} placeholder="Faculty Name" required />
            <button type="submit" className="dashboard-button">Create Faculty</button>
          </form>
        </div>

        <div style={{marginBottom: '20px'}}>
          <h4>Faculties</h4>
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {faculties.map(f=> (
                <tr key={f.id}>
                  <td>
                    {editingFac === f.id ? (
                      <input className="dashboard-input" defaultValue={f.name} onBlur={e=>updateFac(f.id, e.target.value)} />
                    ) : f.name}
                  </td>
                  <td>
                    <button className="dashboard-button edit" onClick={()=>setEditingFac(f.id)}>Edit</button>
                    <button className="dashboard-button delete" onClick={()=>deleteFac(f.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{marginBottom: '20px'}}>
          <h4>Add Course</h4>
          <form className="dashboard-form" onSubmit={addCourse}>
            <input className="dashboard-input" placeholder="Course name" value={courseName} onChange={e=>setCourseName(e.target.value)} required />
            <input className="dashboard-input" type="number" placeholder="Min Score" value={minScore} onChange={e=>setMinScore(e.target.value)} required />
            <button type="submit" className="dashboard-button">Create Course</button>
          </form>
        </div>

        <div style={{marginBottom: '20px'}}>
          <h4>Courses</h4>
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Min Score</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {courses.map(c=> (
                <tr key={c.id}>
                  <td>
                    {editingCourse === c.id ? (
                      <input className="dashboard-input" defaultValue={c.name} onBlur={e=>{const newName = e.target.value; updateCour(c.id, {name: newName, minScore: c.minScore});}} />
                    ) : c.name}
                  </td>
                  <td>
                    {editingCourse === c.id ? (
                      <input className="dashboard-input" type="number" defaultValue={c.minScore} onBlur={e=>{const newScore = Number(e.target.value); updateCour(c.id, {name: c.name, minScore: newScore});}} />
                    ) : c.minScore}
                  </td>
                  <td>
                    <button className="dashboard-button edit" onClick={()=>setEditingCourse(c.id)}>Edit</button>
                    <button className="dashboard-button delete" onClick={()=>deleteCour(c.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <button className="dashboard-button publish" onClick={publish}>Publish Admissions (demo)</button>
        </div>
      </section>

      <div className="dashboard-section" style={{width: '80%', margin: '0 auto'}}>
        <h3>Activity Log</h3>
        <div style={{overflowX: 'auto'}}>
          <table className="dashboard-table" style={{width: '100%', margin: '0 auto', tableLayout: 'fixed'}}>
            <thead>
              <tr>
                <th style={{width: '20%'}}>Timestamp</th>
                <th style={{width: '30%'}}>User ID</th>
                <th style={{width: '30%'}}>Details</th>
                <th style={{width: '20%'}}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {activities.map(act => (
                <tr key={act.id}>
                  <td style={{wordWrap: 'break-word'}}>{new Date(act.timestamp).toLocaleString()}</td>
                  <td style={{wordWrap: 'break-word'}}>{act.userId}</td>
                  <td style={{wordWrap: 'break-word'}}>{formatDetails(act.action, act.details)}</td>
                  <td style={{display: 'flex', gap: '10px'}}>
                    <button className="dashboard-button delete" onClick={()=>deleteAct(act.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className={`dashboard-message ${msg.includes('error') || msg.includes('Error') ? 'error' : 'success'}`}>{msg}</p>
    </div>
  );
}
