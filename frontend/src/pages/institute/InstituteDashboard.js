import React, {useState, useEffect} from 'react';
import { getInstitutions, getCoursesByInstitution, updateCourse, deleteCourse, logActivity } from '../../services/dbService';
import { useAuth } from '../../services/AuthContext';

export default function InstituteDashboard(){
  const { user, profile, logout } = useAuth();
  const [institutions, setInstitutions] = useState([]);
  const [selected, setSelected] = useState('');
  const [courses, setCourses] = useState([]);
  const [msg, setMsg] = useState('');
  const [editingCourse, setEditingCourse] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', minScore: '' });

  if (!user) {
    return <div>Please log in to access the institute dashboard.</div>;
  }

  const defaultInstitutions = [
    {id: 'limkokwing', name: 'Limkokwing University of Creative Technology'},
    {id: 'nuls', name: 'National University of Lesotho'},
    {id: 'botho', name: 'Botho University'},
    {id: 'lesotho-college', name: 'Lesotho College of Education'},
    {id: 'lerotholi-poly', name: 'Lerotholi Polytechnic'},
    {id: 'smu', name: 'St. Monica\'s University'}
  ];

  useEffect(() => {
    (async () => {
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
    })();
  }, []);

  async function loadCourses(){ if(!selected) return; try{ setCourses(await getCoursesByInstitution(selected)); setMsg('Courses loaded successfully'); }catch(err){ setMsg(err.message); } }

  const handleEdit = (course) => {
    setEditingCourse(course.id);
    setEditForm({ name: course.name, minScore: course.minScore });
  };

  const handleUpdate = async () => {
    if (!editingCourse) return;
    try {
      await updateCourse(editingCourse, editForm);
      await logActivity(user.uid, 'update_course', {courseId: editingCourse, newData: editForm});
      setCourses(courses.map(c => c.id === editingCourse ? { ...c, ...editForm } : c));
      setEditingCourse(null);
      setEditForm({ name: '', minScore: '' });
      setMsg('Course updated successfully');
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleDelete = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    try {
      await deleteCourse(courseId);
      await logActivity(user.uid, 'delete_course', {courseId});
      setCourses(courses.filter(c => c.id !== courseId));
      setMsg('Course deleted successfully');
    } catch (err) {
      setMsg(err.message);
    }
  };

  const cancelEdit = () => {
    setEditingCourse(null);
    setEditForm({ name: '', minScore: '' });
  };

  return (
    <div className="dashboard-container">
      <h2 className="dashboard-header">Institute Dashboard</h2>
      <p style={{textAlign: 'center', marginBottom: '20px'}}>Welcome, {profile?.name}!</p>

      <section className="dashboard-section">
        <h3>My Institution</h3>
        <div style={{marginBottom: '20px'}}>
          <label className="dashboard-label">Select Institution</label>
          <select className="dashboard-select" value={selected} onChange={e=>setSelected(e.target.value)} onBlur={loadCourses}>
            <option value="">--select--</option>
            {institutions.map(i=> <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </div>
      </section>

      <section className="dashboard-section">
        <h3>Courses</h3>
        <button className="dashboard-button" onClick={loadCourses} style={{marginBottom: '20px'}}>Load Courses</button>
        {courses.length > 0 ? (
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Course Name</th>
                <th>Minimum Score</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {courses.map(c=> (
                <tr key={c.id}>
                  <td>
                    {editingCourse === c.id ? (
                      <input
                        className="dashboard-input"
                        value={editForm.name}
                        onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                      />
                    ) : (
                      c.name
                    )}
                  </td>
                  <td>
                    {editingCourse === c.id ? (
                      <input
                        className="dashboard-input"
                        type="number"
                        value={editForm.minScore}
                        onChange={(e) => setEditForm({...editForm, minScore: parseInt(e.target.value)})}
                      />
                    ) : (
                      c.minScore
                    )}
                  </td>
                  <td>
                    {editingCourse === c.id ? (
                      <div style={{display: 'flex', gap: '10px'}}>
                        <button className="dashboard-button" onClick={handleUpdate}>Save</button>
                        <button className="dashboard-button delete" onClick={cancelEdit}>Cancel</button>
                      </div>
                    ) : (
                      <div style={{display: 'flex', gap: '10px'}}>
                        <button className="dashboard-button edit" onClick={() => handleEdit(c)}>Edit</button>
                        <button className="dashboard-button delete" onClick={() => handleDelete(c.id)}>Delete</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No courses loaded yet. Select an institution and click "Load Courses".</p>
        )}
      </section>

      <p className={`dashboard-message ${msg.includes('error') || msg.includes('Error') ? 'error' : 'success'}`}>{msg}</p>
    </div>
  );
}
