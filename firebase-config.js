// Firebase web config for the Tajweedia student pages.
// This is public: it ships inside the page and is not a secret. Access control
// is the Firestore rules, not this key.
// No analytics: this project deliberately loads nothing from Google Analytics,
// and measurementId is left out on purpose.
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAi5cv7O3cg0KeEzgUAH96LMsoQxc6L3JU",
  authDomain: "tajweedia6.firebaseapp.com",
  projectId: "tajweedia6",
  storageBucket: "tajweedia6.firebasestorage.app",
  messagingSenderId: "349283102563",
  appId: "1:349283102563:web:91b2773efef8ea2ccced56"
};
// Accounts are made with a made-up address; the child never sees it.
export const STUDENT_DOMAIN = "students.tajweedia.app";
