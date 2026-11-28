
/*
|--------------------------------------------------------------------------
| FIREBASE CONFIGURATION
|--------------------------------------------------------------------------
*/

// Configurazione del progetto Firebase.
const firebaseConfig = {

    apiKey: "AIzaSyASFTWFqXvNMjzRFft_RAinbcvRqGWSv3Q",

    authDomain: "shopping-list-7a1fa.firebaseapp.com",

    projectId: "shopping-list-7a1fa",

    storageBucket: "shopping-list-7a1fa.firebasestorage.app",

    messagingSenderId: "910779573817",

    appId: "1:910779573817:web:739960d3b958a13a044fe8",

    measurementId: "G-3FMHEM164K"

};


/*
|--------------------------------------------------------------------------
| INITIALIZE FIREBASE
|--------------------------------------------------------------------------
*/

// Inizializza Firebase.
firebase.initializeApp(firebaseConfig);

// Inizializza Authentication.
const auth = firebase.auth();

// Inizializza Firestore.
const db = firebase.firestore();


/*
|--------------------------------------------------------------------------
| GLOBAL REFERENCES
|--------------------------------------------------------------------------
*/

// Rende disponibili i servizi agli altri file JavaScript.
window.firebaseApp = firebase.app();

window.firebaseAuth = auth;

window.firebaseDb = db;
