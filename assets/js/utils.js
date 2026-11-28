
const STORAGE_KEY = "shoppingListData";

/**
 * Carica i dati salvati nel browser.
 */
function loadData() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (savedData) {
            return JSON.parse(savedData);
        }
    } catch (error) {
        console.error("Errore durante il caricamento:", error);
    }

    return null;
}

/**
 * Salva i dati nel browser.
 */
function saveData(data) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
        console.error("Errore durante il salvataggio:", error);
        alert("Non è stato possibile salvare i dati.");
    }
}

/**
 * Genera un identificativo univoco.
 */
function createId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

/**
 * Restituisce la data corrente in formato italiano.
 */
function formatDate(dateValue) {
    return new Date(dateValue).toLocaleDateString("it-IT", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

/**
 * Protegge il testo inserito dall'utente
 * prima di inserirlo nell'HTML.
 */
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}
