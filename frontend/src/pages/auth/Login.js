import React, {useState} from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../firebase';
import { useNavigate } from 'react-router-dom';
import { logActivity } from '../../services/dbService';
import { FaSignInAlt } from 'react-icons/fa';

export default function Login(){
  const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [msg,setMsg]=useState('');
  const nav = useNavigate();
  const handle = async (e)=>{
    e.preventDefault();
    try{
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      await logActivity(userCredential.user.uid, 'login', {email});
      setMsg('Logged in');
      nav('/');
    }catch(err){ setMsg(err.message); }
  };
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <FaSignInAlt className="auth-icon" />
          <h2>Login to Your Account</h2>
          <p>Welcome back! Please sign in to continue.</p>
        </div>

        <form onSubmit={handle} className="auth-form">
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
              placeholder="Enter your password"
              required
            />
          </div>

          <button type="submit" className="auth-button">
            <FaSignInAlt style={{marginRight: '8px'}} />
            Sign In
          </button>
        </form>

        {msg && (
          <div className={`auth-message ${msg.includes('error') || msg.includes('Error') ? 'error' : 'success'}`}>
            {msg}
          </div>
        )}

        <div className="auth-footer">
          <p>Don't have an account? <a href="/register">Create one here</a></p>
        </div>
      </div>
    </div>
  );
}
