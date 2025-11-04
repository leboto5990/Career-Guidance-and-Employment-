import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import AdminDashboard from './pages/admin/AdminDashboard';
import InstituteDashboard from './pages/institute/InstituteDashboard';
import StudentDashboard from './pages/student/StudentDashboard';
import CompanyDashboard from './pages/company/CompanyDashboard';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { AuthProvider, useAuth } from './services/AuthContext';
import {
  FaHome, FaSignInAlt, FaUserPlus, FaUserGraduate, FaUniversity,
  FaBuilding, FaUserCog, FaBars, FaTimes, FaChevronDown,
  FaGraduationCap, FaBriefcase, FaSchool, FaCog
} from 'react-icons/fa';
import './App.css';

function Sidebar({ isOpen, toggleSidebar, user, profile }) {
  const location = useLocation();
  const role = profile?.role;

  const menuItems = [
    { path: '/', icon: <FaHome />, label: 'Home', public: true },
    { path: '/login', icon: <FaSignInAlt />, label: 'Login', public: true },
    { path: '/register', icon: <FaUserPlus />, label: 'Register', public: true },
  ];

  if (user && profile) {
    if (role === 'student' || role === 'admin') {
      menuItems.push({ path: '/student', icon: <FaUserGraduate />, label: 'Student Dashboard' });
    }
    if (role === 'institute' || role === 'admin') {
      menuItems.push({ path: '/institute', icon: <FaUniversity />, label: 'Institute Dashboard' });
    }
    if (role === 'company' || role === 'admin') {
      menuItems.push({ path: '/company', icon: <FaBuilding />, label: 'Company Dashboard' });
    }
    if (role === 'admin') {
      menuItems.push({ path: '/admin', icon: <FaUserCog />, label: 'Admin Dashboard' });
    }
  }

  return (
    <div className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <FaGraduationCap className="logo-icon" />
          <span>Career Platform</span>
        </div>
        <button className="sidebar-close" onClick={toggleSidebar}>
          <FaTimes />
        </button>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`sidebar-link ${location.pathname === item.path ? 'active' : ''}`}
            onClick={toggleSidebar}
          >
            {item.icon}
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      {user && profile && (
        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">
              {profile.name?.charAt(0).toUpperCase()}
            </div>
            <div className="user-details">
              <div className="user-name">{profile.name}</div>
              <div className="user-role">{role}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TopNavbar({ toggleSidebar, user, profile, logout }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      setDropdownOpen(false);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <nav className="top-navbar">
      <div className="navbar-left">
        <button className="menu-toggle" onClick={toggleSidebar}>
          <FaBars />
          <span className="menu-text">MENU</span>
        </button>
        <div className="navbar-brand">
          <FaGraduationCap className="brand-icon" />
          <span>Career Guidance Platform</span>
        </div>
      </div>

      <div className="navbar-right">
        {user && profile ? (
          <div className="user-menu">
            <button
              className="user-menu-toggle"
              onClick={() => setDropdownOpen(!dropdownOpen)}
            >
              <div className="user-avatar-small">
                {profile.name?.charAt(0).toUpperCase()}
              </div>
              <span>{profile.name}</span>
              <FaChevronDown className="dropdown-icon" />
            </button>

            {dropdownOpen && (
              <div className="user-dropdown">
                <div className="dropdown-item">
                  <strong>{profile.name}</strong>
                </div>
                <div className="dropdown-item">
                  Role: {profile.role}
                </div>
                <div className="dropdown-divider"></div>
                <button className="dropdown-item logout-btn" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="auth-links">
            <Link to="/login" className="auth-link">Login</Link>
            <Link to="/register" className="auth-link primary">Register</Link>
          </div>
        )}
      </div>
    </nav>
  );
}

function AppContent() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, profile, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  const role = profile?.role;
  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  return (
    <div className="app-container">
      <Sidebar isOpen={sidebarOpen} toggleSidebar={toggleSidebar} user={user} profile={profile} />
      <div className="main-content">
        <TopNavbar toggleSidebar={toggleSidebar} user={user} profile={profile} logout={logout} />

        <div className="page-content">
          <Routes>
            <Route path="/" element={<Home/>} />
            <Route path="/login" element={<Login/>} />
            <Route path="/register" element={<Register/>} />
            <Route path="/admin" element={user && role === 'admin' ? <AdminDashboard/> : <div className="access-denied">Access denied. Admin role required.</div>} />
            <Route path="/institute" element={user && (role === 'institute' || role === 'admin') ? <InstituteDashboard/> : <div className="access-denied">Access denied.</div>} />
            <Route path="/student" element={user && (role === 'student' || role === 'admin') ? <StudentDashboard/> : <div className="access-denied">Access denied.</div>} />
            <Route path="/company" element={user && (role === 'company' || role === 'admin') ? <CompanyDashboard/> : <div className="access-denied">Access denied.</div>} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

export default function App(){
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}
