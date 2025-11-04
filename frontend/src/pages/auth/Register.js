import React, {useState} from 'react';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { auth, db } from '../../firebase';
import { setDoc, doc } from 'firebase/firestore';
import { logActivity } from '../../services/dbService';
import { FaUserPlus } from 'react-icons/fa';

export default function Register(){
  const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [role,setRole]=useState('student');
  const [name,setName]=useState(''); const [msg,setMsg]=useState('');
  const handle = async (e)=>{
    e.preventDefault();
    try{
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await sendEmailVerification(cred.user);
      // create profile
      await setDoc(doc(db,'users',cred.user.uid), {name, email, role, createdAt: Date.now()});
      await logActivity(cred.user.uid, 'register', {email, role, name});
      setMsg('Registered. Please check your email for verification.');
    }catch(err){ setMsg(err.message); }
  };
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <FaUserPlus className="auth-icon" />
          <h2>Create Your Account</h2>
          <p>Join our platform to get started with your career journey.</p>
        </div>

        <form onSubmit={handle} className="auth-form">
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              className="form-input"
              value={name}
              onChange={e=>setName(e.target.value)}
              placeholder="Enter your full name"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              className="form-input"
              type="email"
              value={email}
              onChange={e=>setEmail(e.target.value)}
              placeholder="Enter your email address"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="form-input"
              type="password"
              value={password}
              onChange={e=>setPassword(e.target.value)}
              placeholder="Create a strong password"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Account Type</label>
            <select className="form-select" value={role} onChange={e=>setRole(e.target.value)}>
              <option value="student">Student</option>
              <option value="institute">Educational Institute</option>
              <option value="company">Company</option>
              <option value="admin">Administrator</option>
            </select>
          </div>

          <button type="submit" className="auth-button">
            <FaUserPlus style={{marginRight: '8px'}} />
            Create Account
          </button>
        </form>

        {msg && (
          <div className={`auth-message ${msg.includes('error') || msg.includes('Error') ? 'error' : 'success'}`}>
            {msg}
          </div>
        )}

        <div className="auth-footer">
          <p>Already have an account? <a href="/login">Sign in here</a></p>
        </div>
      </div>
    </div>
  );
}
