import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { logActivity } from './dbService';

const AuthContext = createContext();

export function AuthProvider({ children }){
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    const unsubscribe = onAuthStateChanged(auth, async (u)=>{
      setUser(u);
      if(u){
        // fetch profile
        const snap = await getDoc(doc(db, 'users', u.uid));
        setProfile(snap.exists() ? snap.data() : null);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const logout = async () => {
    if (user) {
      await logActivity(user.uid, 'logout', {});
    }
    await signOut(auth);
  };

  return <AuthContext.Provider value={{user, profile, loading, logout}}>{children}</AuthContext.Provider>;
}

export function useAuth(){ return useContext(AuthContext); }
