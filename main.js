const firebaseConfig = {
  apiKey: "AIzaSyBMRItJxBgK9Xal29VCaiWYq17-R68HZ3k",
  authDomain: "webcheck-in-forms.firebaseapp.com",
  databaseURL: "https://webcheck-in-forms-default-rtdb.firebaseio.com",
  projectId: "webcheck-in-forms",
  storageBucket: "webcheck-in-forms.appspot.com",
  messagingSenderId: "18112119247",
  appId: "1:18112119247:web:888903c9c43d6e2a0092ba"
};
firebase.initializeApp(firebaseConfig);
const webformDB = firebase.database().ref("Web-checkin-form");
document.getElementById("WebForm").addEventListener("submit", submitForm);

let db;
const request = indexedDB.open('formDB', 1);

request.onupgradeneeded = function (event) {
  db = event.target.result;
  db.createObjectStore('offlineForms', { autoIncrement: true });
};

request.onsuccess = function (event) {
  db = event.target.result;
  console.log('IndexedDB initialized');
};

request.onerror = function (event) {
  console.error('IndexedDB error', event.target.errorCode);
};

window.addEventListener("online", syncOfflineDataToFirebase);

function submitForm(e) {
  e.preventDefault();

  const name = getElementVal("name");
  const contactno = getElementVal("contactno");
  const emailid = getElementVal("email");
  const Purpose = getElementVal("Purpose");
  const Location = getElementVal("Location");
  const DeviceName = getElementVal("DeviceName");
  const SerialNo = getElementVal("SerialNo");
  const Clientname = getElementVal("Clientname");
  const Remarks = getElementVal("Remarks");

  const handleSubmission = (latitude = null, longitude = null) => {
    if (!navigator.onLine) {
      saveToIndexedDB(name, contactno, emailid, Purpose, Location, DeviceName, SerialNo, Clientname, Remarks, latitude, longitude);
      alert("No internet connection. Form data saved offline.");
    } else {
      saveMessages(name, contactno, emailid, Purpose, Location, DeviceName, SerialNo, Clientname, Remarks, latitude, longitude);
      alert("Form submitted successfully.");
    }
    document.getElementById("WebForm").reset();
  };

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        handleSubmission(latitude, longitude);
      },
      (error) => {
        console.warn("Geolocation failed. Submitting without location.");
        handleSubmission(); 
      }
    );
  } else {
    handleSubmission(); 
  }
}


function getElementVal(id) {
  return document.getElementById(id).value;
}

function saveMessages(name, contactno, emailid, Purpose, Location, DeviceName, SerialNo, Clientname, Remarks, latitude, longitude) {
  const newWebForm = webformDB.push();
  newWebForm.set({
    name,
    contactno,
    emailid,
    Purpose,
    Location,
    DeviceName,
    SerialNo,
    Clientname,
    Remarks,
    latitude,
    longitude,
    timestamp: new Date().toISOString()
  });
}

function saveToIndexedDB(name, contactno, emailid, Purpose, Location, DeviceName, SerialNo, Clientname, Remarks, latitude, longitude) {
  const transaction = db.transaction('offlineForms', 'readwrite');
  const store = transaction.objectStore('offlineForms');
  const formData = {
    name,
    contactno,
    emailid,
    Purpose,
    Location,
    DeviceName,
    SerialNo,
    Clientname,
    Remarks,
    latitude,
    longitude,
    timestamp: new Date().toISOString()
  };
  const request = store.add(formData);
  request.onsuccess = function () {
    console.log('Form data saved locally');
  };
  request.onerror = function (event) {
    console.error("Error saving data to IndexedDB", event.target.error);
  };
}

function syncOfflineDataToFirebase() {
  const transaction = db.transaction('offlineForms', 'readonly');
  const store = transaction.objectStore('offlineForms');
  const getAllRequest = store.getAll();

  getAllRequest.onsuccess = function () {
    const offlineData = getAllRequest.result;

    if (offlineData.length === 0) {
      console.log("No offline data to sync");
      return;
    }

    console.log("Syncing", offlineData);

    offlineData.forEach((entry, index) => {
      saveMessages(entry.name, entry.contactno, entry.emailid, entry.Purpose, entry.Location, entry.DeviceName, entry.SerialNo, entry.Clientname, entry.Remarks, entry.latitude, entry.longitude);

      const deleteTx = db.transaction("offlineForms", "readwrite");
      const deleteStore = deleteTx.objectStore("offlineForms");
      deleteStore.delete(index + 1); // Assumes keys are 1, 2, 3,...
    });

    alert("Offline data synced to Firebase.");
  };

  getAllRequest.onerror = function (event) {
    console.error("Failed to read offline data:", event.target.error);
  };
}
