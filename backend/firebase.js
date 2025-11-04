import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDqDu7pqPfSl9FVwabg0YRDOm60OxYDovU",
  authDomain: "tshepo-64d0b.firebaseapp.com",
  projectId: "tshepo-64d0b",
  storageBucket: "tshepo-64d0b.firebasestorage.app",
  messagingSenderId: "910674718797",
  appId: "1:910674718797:web:e6258ce7a1ef4bf3886c04",
  measurementId: "G-9DVT3ZSTP3"
};

const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);

export default db;
