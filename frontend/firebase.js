// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "vingo-ceddf.firebaseapp.com",
  projectId: "vingo-ceddf",
  storageBucket: "vingo-ceddf.firebasestorage.app",
  messagingSenderId: "342008474669",
  appId: "1:342008474669:web:99141251b0bbc74a8e5ca4",
  measurementId: "G-WXZK7MM0R3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
export{app, analytics, auth}