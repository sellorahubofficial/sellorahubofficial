// Firebase Configuration for SelloraHubOfficial
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// Firebase configuration (DO NOT MODIFY)
const firebaseConfig = {
  apiKey: "AIzaSyAjDDeUcvxV7pxi68Gw_CDmUXQPPr1HZ5A",
  authDomain: "sellorahubofficial-50a12.firebaseapp.com",
  projectId: "sellorahubofficial-50a12",
  storageBucket: "sellorahubofficial-50a12.firebasestorage.app",
  messagingSenderId: "878513005460",
  appId: "1:878513005460:web:07042393ad3b6812d62581"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth();
signInAnonymously(auth);

// Global variables
let currentUser = null;
let unsubscribeChannels = null;
let unsubscribeSettings = null;

// Listen for auth state changes
auth.onAuthStateChanged((user) => {
  currentUser = user;
  
  if (user) {
    console.log('User is signed in:', user.uid);
    
    // Start listening to Firestore data
    initializeFirestoreListeners();
  } else {
    console.log('User is signed out');
  }
});

// Initialize Firestore listeners
function initializeFirestoreListeners() {
  // Listen to channels collection
  unsubscribeChannels = listenToChannels();
  
  // Listen to settings
  unsubscribeSettings = listenToSettings();
}

// Listen to channels collection
function listenToChannels() {
  const channelsRef = collection(db, 'channels');
  const q = query(channelsRef, orderBy('createdAt', 'desc'));
  
  return onSnapshot(q, (snapshot) => {
    const channels = [];
    
    snapshot.forEach((doc) => {
      const channel = {
        id: doc.id,
        ...doc.data()
      };
      channels.push(channel);
    });
    
    // Update the UI with channels
    if (window.mainApp && window.mainApp.setChannels) {
      window.mainApp.setChannels(channels);
    }
    
    // Also update admin page if open
    if (window.adminApp && window.adminApp.setChannels) {
      window.adminApp.setChannels(channels);
    }
  }, (error) => {
    console.error('Error listening to channels:', error);
  });
}

// Listen to settings
function listenToSettings() {
  const settingsRef = doc(db, 'settings', 'global');
  
  return onSnapshot(settingsRef, (doc) => {
    if (doc.exists()) {
      const settings = doc.data();
      
      // Update site lock status
      if (window.mainApp && window.mainApp.setSiteLock) {
        window.mainApp.setSiteLock(
          settings.siteLocked || false,
          settings.lockMessage || "Site temporarily locked by ARTN LABS due to pending payment.",
          settings.unlockPassword || ""
        );
      }
      
      // Also update super admin page if open
      if (window.superAdminApp && window.superAdminApp.updateSettings) {
        window.superAdminApp.updateSettings(settings);
      }
    } else {
      // Create default settings if they don't exist
      const defaultSettings = {
        siteLocked: false,
        lockMessage: "Site temporarily locked by ARTN LABS due to pending payment.",
        unlockPassword: "",
        updatedAt: new Date()
      };
      
      setDoc(settingsRef, defaultSettings).catch(error => {
        console.error('Error creating default settings:', error);
      });
    }
  }, (error) => {
    console.error('Error listening to settings:', error);
  });
}

// Admin Functions
async function addChannel(channelData) {
  try {
    // Add timestamp
    channelData.createdAt = new Date();
    
    const docRef = await addDoc(collection(db, 'channels'), channelData);
    console.log('Channel added with ID:', docRef.id);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error adding channel:', error);
    return { success: false, error: error.message };
  }
}

async function updateChannel(channelId, channelData) {
  try {
    const channelRef = doc(db, 'channels', channelId);
    await updateDoc(channelRef, channelData);
    console.log('Channel updated:', channelId);
    return { success: true };
  } catch (error) {
    console.error('Error updating channel:', error);
    return { success: false, error: error.message };
  }
}

async function deleteChannel(channelId) {
  try {
    await deleteDoc(doc(db, 'channels', channelId));
    console.log('Channel deleted:', channelId);
    return { success: true };
  } catch (error) {
    console.error('Error deleting channel:', error);
    return { success: false, error: error.message };
  }
}

async function updateSettings(settingsData) {
  try {
    const settingsRef = doc(db, 'settings', 'global');
    settingsData.updatedAt = new Date();
    await updateDoc(settingsRef, settingsData);
    console.log('Settings updated');
    return { success: true };
  } catch (error) {
    console.error('Error updating settings:', error);
    return { success: false, error: error.message };
  }
}

// Export functions for use in other files
window.firebaseApp = {
  addChannel,
  updateChannel,
  deleteChannel,
  updateSettings,
  db,
  auth,
  currentUser: () => currentUser,
  signOut: () => auth.signOut()
};