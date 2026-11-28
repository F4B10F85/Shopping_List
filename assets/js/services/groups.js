/* =========================================================
   SHOPPING LIST
   Gestione gruppi e sincronizzazione Firebase
========================================================= */

let activeGroupId = null;
let activeGroupName = "";
let activeGroupInviteCode = "";
let activeGroupUnsubscribe = null;
let userGroups = [];
let applyingRemoteData = false;


/* ---------------------------------------------------------
   1. RIFERIMENTI FIRESTORE
--------------------------------------------------------- */

function getUserGroupsRef(uid = currentUser.uid) {
    return firebaseDb
        .collection("users")
        .doc(uid)
        .collection("groups");
}

function getGroupRef(groupId) {
    return firebaseDb.collection("groups").doc(groupId);
}

function getGroupDataRef(groupId) {
    return getGroupRef(groupId)
        .collection("data")
        .doc("main");
}

function getGroupMembersRef(groupId) {
    return getGroupRef(groupId)
        .collection("members");
}


/* ---------------------------------------------------------
   2. CODICE INVITO
--------------------------------------------------------- */

function generateInviteCode() {

    const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const randomValues = new Uint8Array(8);

    crypto.getRandomValues(randomValues);

    return Array.from(randomValues)
        .map(value => characters[value % characters.length])
        .join("");
}


/* ---------------------------------------------------------
   3. CARICAMENTO GRUPPI UTENTE
--------------------------------------------------------- */

async function loadUserGroups() {

    const snapshot = await getUserGroupsRef().get();

    userGroups = snapshot.docs.map(document => ({
        id: document.id,
        ...document.data()
    }));

    return userGroups;
}


/* ---------------------------------------------------------
   4. CARICAMENTO GRUPPO ATTIVO
--------------------------------------------------------- */

async function loadActiveGroup(groupId) {

    if (activeGroupUnsubscribe) {
        activeGroupUnsubscribe();
        activeGroupUnsubscribe = null;
    }

    const group = userGroups.find(item => item.id === groupId);

    if (!group) {
        throw new Error("Non fai parte di questo gruppo.");
    }

    activeGroupId = group.id;
    activeGroupName = group.name;
    activeGroupInviteCode = group.inviteCode || "";

    localStorage.setItem(
        `activeShoppingGroup_${currentUser.uid}`,
        activeGroupId
    );

    const dataRef = getGroupDataRef(activeGroupId);
    const snapshot = await dataRef.get();

    if (snapshot.exists) {

        const savedData = snapshot.data();

        appData = savedData.appData || structuredClone(initialData);

    } else {

        appData = structuredClone(initialData);

        await dataRef.set({
            appData: appData,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedBy: currentUser.uid
        });

    }

    // Salvataggio locale separato per utente e gruppo.
    saveActiveGroupLocally();

    appInitialized = true;

    // Riceve le modifiche effettuate dagli altri membri.
    activeGroupUnsubscribe = dataRef.onSnapshot(snapshot => {

        if (!snapshot.exists) return;

        const remoteData = snapshot.data().appData;

        if (!remoteData) return;

        applyingRemoteData = true;

        appData = remoteData;

        saveActiveGroupLocally();

        applyingRemoteData = false;

        renderApp();

    }, error => {

        console.error("Errore sincronizzazione Firestore:", error);

    });

    synchronizeDefaultCategories();

    renderApp();
}


/* ---------------------------------------------------------
   5. SALVATAGGIO LOCALE
--------------------------------------------------------- */

function getActiveGroupStorageKey() {

    if (!currentUser || !activeGroupId) {
        return null;
    }

    return `shoppingListData_${currentUser.uid}_${activeGroupId}`;
}


function saveActiveGroupLocally() {

    const key = getActiveGroupStorageKey();

    if (!key) return;

    try {

        localStorage.setItem(key, JSON.stringify(appData));

    } catch (error) {

        console.error("Errore salvataggio locale:", error);

    }
}


/* ---------------------------------------------------------
   6. SALVATAGGIO FIRESTORE
--------------------------------------------------------- */

async function saveGroupData() {

    if (
        !appInitialized ||
        !currentUser ||
        !activeGroupId ||
        applyingRemoteData
    ) {
        return;
    }

    saveActiveGroupLocally();

    try {

        await getGroupDataRef(activeGroupId).set({

            appData: appData,

            updatedAt: firebase.firestore.FieldValue.serverTimestamp(),

            updatedBy: currentUser.uid

        });

    } catch (error) {

        console.error("Errore salvataggio Firestore:", error);

    }
}


/* ---------------------------------------------------------
   7. INIZIALIZZAZIONE UTENTE
--------------------------------------------------------- */

async function initializeUserWorkspace(user) {

    currentUser = user;

    appInitialized = false;

    try {

        await loadUserGroups();

        if (userGroups.length === 0) {

            activeGroupId = null;
            activeGroupName = "";
            activeGroupInviteCode = "";

            appData = structuredClone(initialData);

            appInitialized = true;

            Router.currentPage = "group";

            renderApp();

            return;

        }

        const savedGroupId = localStorage.getItem(
            `activeShoppingGroup_${currentUser.uid}`
        );

        const savedGroupExists = userGroups.some(group => {
            return group.id === savedGroupId;
        });

        const groupToLoad = savedGroupExists
            ? savedGroupId
            : userGroups[0].id;

        await loadActiveGroup(groupToLoad);

    } catch (error) {

        console.error("Errore caricamento gruppo:", error);

        alert("Non è stato possibile caricare i tuoi gruppi.");

    }
}


/* ---------------------------------------------------------
   8. CREAZIONE GRUPPO
--------------------------------------------------------- */

async function handleCreateGroup(event) {

    event.preventDefault();

    const input = document.getElementById("newGroupName");

    const groupName = input.value.trim();

    if (!groupName) return;

    const button = event.submitter;

    if (button) button.disabled = true;

    try {

        const groupRef = firebaseDb.collection("groups").doc();

        const inviteCode = generateInviteCode();

        const batch = firebaseDb.batch();

        const groupData = {
            name: groupName,
            ownerId: currentUser.uid,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        const memberData = {
            email: currentUser.email,
            role: "owner",
            joinedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        const inviteData = {
            groupId: groupRef.id,
            groupName: groupName,
            createdBy: currentUser.uid,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            active: true
        };

        batch.set(groupRef, groupData);

        batch.set(
            getGroupMembersRef(groupRef.id).doc(currentUser.uid),
            memberData
        );

        batch.set(
            getUserGroupsRef().doc(groupRef.id),
            {
                name: groupName,
                role: "owner",
                inviteCode: inviteCode
            }
        );

        batch.set(
            firebaseDb.collection("invites").doc(inviteCode),
            inviteData
        );

        batch.set(
            getGroupDataRef(groupRef.id),
            {
                appData: structuredClone(initialData),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedBy: currentUser.uid
            }
        );

        await batch.commit();

        await loadUserGroups();

        Router.currentPage = "home";

        await loadActiveGroup(groupRef.id);

    } catch (error) {

        console.error("Errore creazione gruppo:", error);

        alert("Impossibile creare il gruppo: " + error.message);

        if (button) button.disabled = false;

    }
}


/* ---------------------------------------------------------
   9. ACCESSO A UN GRUPPO
--------------------------------------------------------- */

async function handleJoinGroup(event) {

    event.preventDefault();

    const input = document.getElementById("joinGroupCode");

    const inviteCode = input.value.trim().toUpperCase();

    if (!inviteCode) return;

    const button = event.submitter;

    if (button) button.disabled = true;

    try {

        const inviteRef = firebaseDb
            .collection("invites")
            .doc(inviteCode);

        const inviteSnapshot = await inviteRef.get();

        if (!inviteSnapshot.exists) {
            throw new Error("Codice invito non valido.");
        }

        const invite = inviteSnapshot.data();

        if (!invite.active) {
            throw new Error("Questo invito non è più attivo.");
        }

        const groupRef = getGroupRef(invite.groupId);

        const batch = firebaseDb.batch();

        batch.set(
            getGroupMembersRef(invite.groupId).doc(currentUser.uid),
            {
                email: currentUser.email,
                role: "member",
                inviteCode: inviteCode,
                joinedAt: firebase.firestore.FieldValue.serverTimestamp()
            }
        );

        batch.set(
            getUserGroupsRef().doc(invite.groupId),
            {
                name: invite.groupName,
                role: "member",
                inviteCode: inviteCode
            }
        );

        await batch.commit();

        await loadUserGroups();

        Router.currentPage = "home";

        await loadActiveGroup(groupRef.id);

    } catch (error) {

        console.error("Errore accesso gruppo:", error);

        alert("Impossibile entrare nel gruppo: " + error.message);

        if (button) button.disabled = false;

    }
}


/* ---------------------------------------------------------
   10. CAMBIO GRUPPO
--------------------------------------------------------- */

async function switchActiveGroup(groupId) {

    if (groupId === activeGroupId) return;

    appInitialized = false;

    try {

        await loadActiveGroup(groupId);

        Router.currentPage = "home";

        renderApp();

    } catch (error) {

        console.error("Errore cambio gruppo:", error);

        alert("Non è stato possibile cambiare gruppo.");

    }
}


/* ---------------------------------------------------------
   11. COPIA CODICE INVITO
--------------------------------------------------------- */

async function copyGroupInviteCode() {

    if (!activeGroupInviteCode) return;

    try {

        await navigator.clipboard.writeText(activeGroupInviteCode);

        alert("Codice invito copiato.");

    } catch (error) {

        alert("Non è stato possibile copiare il codice.");

    }
}

/* ---------------------------------------------------------
   USCITA DA UN GRUPPO
--------------------------------------------------------- */

async function handleLeaveGroup(groupId) {

    const group = userGroups.find(item => item.id === groupId);

    if (!group) return;

    if (group.role === "owner") {
        alert(
            "Il proprietario non può abbandonare il gruppo. " +
            "Deve prima trasferire la proprietà o eliminare il gruppo."
        );
        return;
    }

    const confirmed = confirm(
        `Vuoi davvero abbandonare il gruppo "${group.name}"?\n\n` +
        "Non avrai più accesso alle liste condivise."
    );

    if (!confirmed) return;

    try {

        const batch = firebaseDb.batch();

        batch.delete(
            getGroupMembersRef(groupId).doc(currentUser.uid)
        );

        batch.delete(
            getUserGroupsRef().doc(groupId)
        );

        await batch.commit();

        if (activeGroupId === groupId) {

            if (activeGroupUnsubscribe) {
                activeGroupUnsubscribe();
                activeGroupUnsubscribe = null;
            }

            activeGroupId = null;
            activeGroupName = "";
            activeGroupInviteCode = "";

        }

        await loadUserGroups();

        if (activeGroupId === null && userGroups.length > 0) {

            await loadActiveGroup(userGroups[0].id);

        } else if (activeGroupId === null) {

            appData = structuredClone(initialData);
            appInitialized = true;
            Router.currentPage = "group";
            renderApp();

        } else {

            renderApp();

        }

    } catch (error) {

        console.error("Errore uscita dal gruppo:", error);

        alert("Impossibile abbandonare il gruppo: " + error.message);

    }
}