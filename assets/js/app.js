
/* =========================================================
   SHOPPING LIST
   Applicazione principale
========================================================= */


/* ---------------------------------------------------------
   1. DATI INIZIALI
--------------------------------------------------------- */

const defaultCategories = [
    {
        id: "supermercato",
        name: "Supermercato",
        icon: "🛒",
        color: "yellow"
    },
    {
        id: "elettronica",
        name: "Elettronica",
        icon: "🔌",
        color: "blue"
    },
    {
        id: "animali",
        name: "Animali",
        icon: "🐶​​",
        color: "pink"
    },
    {
        id: "farmacia",
        name: "Farmacia",
        icon: "💊",
        color: "green"
    },
    {
        id: "casa",
        name: "Casa",
        icon: "🏡",
        color: "purple"
    },
    {
        id: "altro",
        name: "Altro",
        icon: "✦",
        color: "orange"
    }
];

const initialData = {
    categories: defaultCategories,

    items: [],

    archive: [],

    selectedCategory: null
};


/* ---------------------------------------------------------
   2. STATO APPLICAZIONE
--------------------------------------------------------- */

let appData = structuredClone(initialData);
let appInitialized = false;
let currentUser = null;

/**
 * Aggiorna le categorie predefinite mantenendo
 * tutte le categorie personalizzate dell'utente.
 */

function synchronizeDefaultCategories() {

    const existingCategories = Array.isArray(appData.categories)
        ? appData.categories
        : [];

    const existingById = new Map(
        existingCategories.map(category => [category.id, category])
    );

    // Ricrea le categorie predefinite mantenendo
    // l'ordine eventualmente già salvato.
    const updatedDefaultCategories = defaultCategories.map(
        (defaultCategory, index) => {

            const existing = existingById.get(defaultCategory.id);

            return {
                ...structuredClone(defaultCategory),
                order: Number.isFinite(existing?.order)
                    ? existing.order
                    : index
            };
        }
    );

    // Recupera tutte le categorie personalizzate.
    const customCategories = existingCategories
        .filter(category => {
            return !defaultCategories.some(defaultCategory => {
                return defaultCategory.id === category.id;
            });
        })
        .map((category, index) => {

            return {
                ...category,
                order: Number.isFinite(category.order)
                    ? category.order
                    : defaultCategories.length + index
            };
        });

    // Unisce e ordina tutte le categorie.
    appData.categories = [
        ...updatedDefaultCategories,
        ...customCategories
    ]
        .sort((a, b) => a.order - b.order)
        .map((category, index) => ({
            ...category,
            order: index
        }));

    persistData();
}




let selectedCategoryId = null;


/* ---------------------------------------------------------
   3. SALVATAGGIO
--------------------------------------------------------- */

function persistData() {
    saveGroupData();
}


/* ---------------------------------------------------------
   4. FUNZIONI CATEGORIE
--------------------------------------------------------- */

function getCategory(categoryId) {
    return appData.categories.find(category => {
        return category.id === categoryId;
    });
}

function getCategoryItems(categoryId) {
    return appData.items.filter(item => {
        return item.categoryId === categoryId;
    });
}

function getPendingItems(categoryId) {
    return getCategoryItems(categoryId).filter(item => {
        return !item.purchased;
    });
}

function getPurchasedItems(categoryId) {
    return getCategoryItems(categoryId).filter(item => {
        return item.purchased;
    });
}

function getTotalPendingItems() {
    return appData.items.filter(item => {
        return !item.purchased;
    }).length;
}


/* ---------------------------------------------------------
   5. GESTIONE PRODOTTI
--------------------------------------------------------- */

function addItem(categoryId, name, quantityNote) {
    const cleanName = name.trim();

    if (!cleanName) {
        alert("Inserisci il nome del prodotto.");
        return;
    }

    const newItem = {
        id: createId(),
        categoryId: categoryId,
        name: cleanName,
        quantityNote: quantityNote.trim(),
        purchased: false,
        createdAt: new Date().toISOString()
    };

    appData.items.push(newItem);

    persistData();
    renderApp();
}

function togglePurchased(itemId) {
    const item = appData.items.find(item => {
        return item.id === itemId;
    });

    if (!item) {
        return;
    }

    item.purchased = !item.purchased;

    persistData();
    renderApp();
}

function deleteItem(itemId) {
    const confirmed = confirm("Vuoi eliminare questo prodotto?");

    if (!confirmed) {
        return;
    }

    appData.items = appData.items.filter(item => {
        return item.id !== itemId;
    });

    persistData();
    renderApp();
}

function clearPurchasedItems(categoryId) {
    const purchasedItems = getPurchasedItems(categoryId);

    if (purchasedItems.length === 0) {
        return;
    }

    const confirmed = confirm(
        "Vuoi eliminare tutti i prodotti nel carrello?"
    );

    if (!confirmed) {
        return;
    }

    appData.items = appData.items.filter(item => {
        return !(
            item.categoryId === categoryId &&
            item.purchased
        );
    });

    persistData();
    renderApp();
}


/* ---------------------------------------------------------
   6. ARCHIVIO
--------------------------------------------------------- */

function completeShoppingSession(categoryId) {
    const category = getCategory(categoryId);

    if (!category) {
        return;
    }

    const categoryItems = getCategoryItems(categoryId);

    if (categoryItems.length === 0) {
        alert("Questa lista è vuota.");
        return;
    }

    const confirmed = confirm(
        "Vuoi completare la spesa e archiviare questa lista?"
    );

    if (!confirmed) {
        return;
    }

    const archiveEntry = {
        id: createId(),
        categoryName: category.name,
        categoryIcon: category.icon,
        completedAt: new Date().toISOString(),
        items: categoryItems.map(item => ({
            name: item.name,
            quantityNote: item.quantityNote,
            purchased: item.purchased
        }))
    };

    appData.archive.unshift(archiveEntry);

    appData.items = appData.items.filter(item => {
        return item.categoryId !== categoryId;
    });

    persistData();
    Router.navigate("archive");
}

function restoreArchiveEntry(archiveId) {
    const entry = appData.archive.find(item => {
        return item.id === archiveId;
    });

    if (!entry) {
        return;
    }

    const category = appData.categories.find(item => {
        return item.name === entry.categoryName;
    });

    if (!category) {
        alert("La categoria originale non esiste più.");
        return;
    }

    const confirmed = confirm(
        "Vuoi ripristinare i prodotti di questa lista?"
    );

    if (!confirmed) {
        return;
    }

    entry.items.forEach(item => {
        appData.items.push({
            id: createId(),
            categoryId: category.id,
            name: item.name,
            quantityNote: item.quantityNote,
            purchased: item.purchased,
            createdAt: new Date().toISOString()
        });
    });

    appData.archive = appData.archive.filter(item => {
        return item.id !== archiveId;
    });

    persistData();
    Router.navigate("lists");
    openCategory(category.id);
}


/* ---------------------------------------------------------
   7. COMPONENTI HTML
--------------------------------------------------------- */

function renderItem(item) {
    const purchasedClass = item.purchased ? "purchased" : "";
    const checkedClass = item.purchased ? "checked" : "";
    const checkSymbol = item.purchased ? "✓" : "";

    return `
        <div class="item-card ${purchasedClass}">

            <button
                class="item-check ${checkedClass}"
                onclick="togglePurchased('${item.id}')"
                aria-label="Sposta nel carrello o ripristina"
            >
                ${checkSymbol}
            </button>

            <div class="item-content">
                <div class="item-name">
                    ${escapeHTML(item.name)}
                </div>

                ${
                    item.quantityNote
                        ? `
                            <div class="item-note">
                                ${escapeHTML(item.quantityNote)}
                            </div>
                        `
                        : ""
                }
            </div>

            <button
                class="item-delete"
                onclick="deleteItem('${item.id}')"
                aria-label="Elimina prodotto"
            >
                ×
            </button>

        </div>
    `;
}

function renderEmptyState(title, description) {
    return `
        <div class="empty-state">
            <strong>${escapeHTML(title)}</strong>
            ${escapeHTML(description)}
        </div>
    `;
}


/* ---------------------------------------------------------
   8. HOME
--------------------------------------------------------- */

function renderHome() {

    const pendingCount = getTotalPendingItems();

    const categoryCards = appData.categories.map(category => {

        const pendingItems = getPendingItems(category.id).length;

        return `
            <button
                class="category-card category-${escapeHTML(category.color)}"
                data-category-id="${escapeHTML(category.id)}"
                onclick="handleHomeCategoryClick('${category.id}')"
            >

                <div class="category-card-footer">

                    <span class="category-count">
                        ${pendingItems}
                    </span>

                </div>

                <span class="category-emoji category-drag-handle">
                    ${escapeHTML(category.icon)}
                </span>

                <h3>${escapeHTML(category.name)}</h3>

                <p>
                    ${
                        pendingItems === 1
                            ? "1 prodotto da acquistare"
                            : `${pendingItems} prodotti da acquistare`
                    }
                </p>

                ${
                    categoryManagementMode
                        ? `
                            <div class="category-management-row">

                                <span
                                    class="category-drag-indicator"
                                    aria-hidden="true"
                                >
                                    ⠿ Sposta
                                </span>

                                <span
                                    class="category-delete-button"
                                    onclick="handleCategoryDeleteClick(event, '${category.id}')"
                                >
                                    × Elimina
                                </span>

                            </div>
                        `
                        : ""
                }


            </button>
        `;

    }).join("");


    return `
        <section class="welcome-card">

            <p>BENTORNATO</p>

            <h2>Organizziamo la spesa.</h2>

            <p class="welcome-summary">
                Hai ${pendingCount} prodotti ancora da acquistare.
            </p>

        </section>

        <div class="section-heading home-categories-heading">

            <div>
                <h2>Le tue categorie</h2>
                <p>Scegli dove aggiungere i prodotti.</p>
            </div>

            <div class="category-management-actions">

                <button
                    class="text-button"
                    onclick="showAddCategoryModal()"
                >
                    + Categoria
                </button>

                <button
                    class="manage-categories-button ${categoryManagementMode ? "active" : ""}"
                    onclick="toggleCategoryManagement()"
                >
                    ${categoryManagementMode ? "Fine" : "Gestisci"}
                </button>

            </div>

        </div>

        <div class="category-grid category-grid-home">
            ${categoryCards}
        </div>
    `;
}


/* ---------------------------------------------------------
   TRASCINAMENTO CATEGORIE HOME
--------------------------------------------------------- */


/* ---------------------------------------------------------
   TRASCINAMENTO CATEGORIE HOME
--------------------------------------------------------- */

let categoryDragState = null;
let suppressCategoryClick = false;


// Gestione del clic sulla categoria.
function handleHomeCategoryClick(categoryId) {

    if (categoryManagementMode) {
        return;
    }

    if (suppressCategoryClick) {
        suppressCategoryClick = false;
        return;
    }

    openCategory(categoryId);
}


// Attiva il trascinamento.
function initHomeCategoryDrag() {

    const grid = document.querySelector(".category-grid-home");

    if (!grid) return;


    // INIZIO GESTO
    grid.addEventListener("pointerdown", event => {

        if (!categoryManagementMode) return;

        const handle = event.target.closest(".category-drag-indicator");

        if (!handle) return;

        const card = handle.closest(".category-card");

        if (!card || !grid.contains(card)) return;

        // Evita il clic automatico del browser.
        event.preventDefault();
        event.stopPropagation();

        categoryDragState = {
            card: card,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            moved: false
        };

        card.setPointerCapture(event.pointerId);

    });


    // MOVIMENTO
    grid.addEventListener("pointermove", event => {

        if (!categoryDragState) return;

        if (event.pointerId !== categoryDragState.pointerId) return;

        const state = categoryDragState;

        const distance = Math.hypot(
            event.clientX - state.startX,
            event.clientY - state.startY
        );

        // Soglia minima per distinguere il movimento
        // da un semplice tocco.
        if (!state.moved && distance < 8) return;

        state.moved = true;

        state.card.classList.add("is-dragging");

        const target = document.elementFromPoint(
            event.clientX,
            event.clientY
        )?.closest(".category-card");

        if (!target || target === state.card) return;

        const rect = target.getBoundingClientRect();

        const insertAfter =
            event.clientY > rect.top + rect.height / 2;

        if (insertAfter) {
            grid.insertBefore(state.card, target.nextSibling);
        } else {
            grid.insertBefore(state.card, target);
        }

    });


    // FINE GESTO
    function finishDrag(event) {

        if (!categoryDragState) return;

        if (event.pointerId !== categoryDragState.pointerId) return;

        const state = categoryDragState;

        categoryDragState = null;

        state.card.classList.remove("is-dragging");

        // Impedisce al browser di aprire la categoria
        // dopo il rilascio del dito.
        suppressCategoryClick = true;

        setTimeout(() => {
            suppressCategoryClick = false;
        }, 600);


        // Se non è stato trascinato, non esegue nessuna azione.
        if (!state.moved) {
            return;
        }


        // Recupera il nuovo ordine delle categorie.
        const orderedIds = [
            ...grid.querySelectorAll(".category-card")
        ].map(card => card.dataset.categoryId);


        appData.categories = orderedIds.map((id, index) => {

            const category = appData.categories.find(item => {
                return item.id === id;
            });

            return {
                ...category,
                order: index
            };

        }).filter(Boolean);


        // Salva il nuovo ordine.
        persistData();

        // Aggiorna la Home.
        renderApp();

    }


    grid.addEventListener("pointerup", finishDrag);

    grid.addEventListener("pointercancel", finishDrag);

}





/* ---------------------------------------------------------
   9. LISTE
--------------------------------------------------------- */


let allListsFilter = "all";

// Modalità gestione categorie Home.
let categoryManagementMode = false;


function renderLists() {

    const pendingRows = [];
    const purchasedRows = [];

    appData.categories.forEach(category => {

        const pendingItems = getPendingItems(category.id);
        const purchasedItems = getPurchasedItems(category.id);

        pendingItems.forEach(item => {
            pendingRows.push(
                renderAllListItem(item, category, "pending")
            );
        });

        purchasedItems.forEach(item => {
            purchasedRows.push(
                renderAllListItem(item, category, "purchased")
            );
        });

    });

    const pendingCount = appData.categories.reduce((total, category) => {
        return total + getPendingItems(category.id).length;
    }, 0);

    const purchasedCount = appData.categories.reduce((total, category) => {
        return total + getPurchasedItems(category.id).length;
    }, 0);

    return `
        <div class="section-heading">
            <div>
                <h2>Tutti i prodotti</h2>
                <p>
                    ${pendingCount} da acquistare
                    · ${purchasedCount} nel carrello
                </p>
            </div>
        </div>

        <div class="all-lists-toolbar">

            <input
                type="search"
                id="allListsSearch"
                placeholder="Cerca un prodotto..."
                oninput="applyAllListsFilters()"
            >

            <div class="all-lists-filters">

                <button
                    class="${allListsFilter === "all" ? "active" : ""}"
                    onclick="setAllListsFilter('all')"
                >
                    Tutti
                </button>

                <button
                    class="${allListsFilter === "pending" ? "active" : ""}"
                    onclick="setAllListsFilter('pending')"
                >
                    Da acquistare
                </button>

                <button
                    class="${allListsFilter === "purchased" ? "active" : ""}"
                    onclick="setAllListsFilter('purchased')"
                >
                    Nel carrello
                </button>

            </div>

        </div>

        ${
            pendingRows.length
                ? `
                    <div class="list-group-title" data-list-section="pending">
                        <span>DA ACQUISTARE</span>
                        <span>${pendingCount}</span>
                    </div>

                    <div data-list-section-content="pending">
                        ${pendingRows.join("")}
                    </div>
                `
                : ""
        }

        ${
            purchasedRows.length
                ? `
                    <div class="list-group-title" data-list-section="purchased">
                        <span>NEL CARRELLO</span>
                        <span>${purchasedCount}</span>
                    </div>

                    <div data-list-section-content="purchased">
                        ${purchasedRows.join("")}
                    </div>
                `
                : ""
        }

        <div id="allListsNoResults" style="display:none;">
            ${renderEmptyState(
                "Nessun prodotto trovato",
                "Prova a modificare la ricerca o il filtro."
            )}
        </div>

        ${
            pendingCount + purchasedCount === 0
                ? renderEmptyState(
                    "La tua lista è vuota",
                    "Aggiungi prodotti dalle categorie della Home."
                )
                : ""
        }
    `;
}


// Crea una riga prodotto con indicazione della categoria.
function renderAllListItem(item, category, status) {

    const searchText = [
        item.name,
        category.name,
        item.quantityNote || ""
    ].join(" ").toLowerCase();

    return `
        <div
            class="all-list-item"
            data-list-status="${status}"
            data-search-text="${escapeHTML(searchText)}"
        >

            <div class="all-list-category">
                ${escapeHTML(category.icon)}
                ${escapeHTML(category.name)}
            </div>

            ${renderItem(item)}

        </div>
    `;
}


// Cambia il filtro selezionato.
function setAllListsFilter(filter) {

    allListsFilter = filter;

    const buttons = document.querySelectorAll(
        ".all-lists-filters button"
    );

    buttons.forEach(button => {
        button.classList.remove("active");
    });

    const activeButton = [...buttons].find(button => {
        return button.getAttribute("onclick") ===
            `setAllListsFilter('${filter}')`;
    });

    if (activeButton) {
        activeButton.classList.add("active");
    }

    applyAllListsFilters();
}


// Applica ricerca e filtri.
function applyAllListsFilters() {

    const searchInput = document.getElementById("allListsSearch");

    if (!searchInput) return;

    const search = searchInput.value.trim().toLowerCase();

    const rows = document.querySelectorAll(".all-list-item");

    let visiblePending = 0;
    let visiblePurchased = 0;

    rows.forEach(row => {

        const status = row.dataset.listStatus;
        const text = row.dataset.searchText || "";

        const matchesSearch = text.includes(search);

        const matchesFilter =
            allListsFilter === "all" ||
            allListsFilter === status;

        const visible = matchesSearch && matchesFilter;

        row.style.display = visible ? "" : "none";

        if (visible && status === "pending") {
            visiblePending++;
        }

        if (visible && status === "purchased") {
            visiblePurchased++;
        }

    });

    const pendingSection = document.querySelector(
        '[data-list-section="pending"]'
    );

    const pendingContent = document.querySelector(
        '[data-list-section-content="pending"]'
    );

    const purchasedSection = document.querySelector(
        '[data-list-section="purchased"]'
    );

    const purchasedContent = document.querySelector(
        '[data-list-section-content="purchased"]'
    );

    if (pendingSection) {
        pendingSection.style.display =
            visiblePending ? "" : "none";
    }

    if (pendingContent) {
        pendingContent.style.display =
            visiblePending ? "" : "none";
    }

    if (purchasedSection) {
        purchasedSection.style.display =
            visiblePurchased ? "" : "none";
    }

    if (purchasedContent) {
        purchasedContent.style.display =
            visiblePurchased ? "" : "none";
    }

    const noResults = document.getElementById("allListsNoResults");

    if (noResults) {
        noResults.style.display =
            visiblePending + visiblePurchased === 0 &&
            rows.length > 0
                ? ""
                : "none";
    }
}


/* ---------------------------------------------------------
   10. DETTAGLIO CATEGORIA
--------------------------------------------------------- */

function openCategory(categoryId) {
    selectedCategoryId = categoryId;
    Router.currentPage = "category";

    document.querySelectorAll(".nav-button").forEach(button => {
        button.classList.remove("active");
    });

    renderApp();
}

function renderCategory() {
    const category = getCategory(selectedCategoryId);

    if (!category) {
        return renderLists();
    }

    const pendingItems = getPendingItems(category.id);
    const purchasedItems = getPurchasedItems(category.id);

    const pendingHTML = pendingItems.length
        ? pendingItems.map(renderItem).join("")
        : renderEmptyState(
            "Nessun prodotto da acquistare",
            "Aggiungi qui quello che ti serve."
        );

    const purchasedHTML = purchasedItems.length
        ? purchasedItems.map(renderItem).join("")
        : renderEmptyState(
            "Carrello vuoto",
            "I prodotti acquistati compariranno qui."
        );

    return `
        <button class="back-button" onclick="Router.navigate('home')">
            ← Torna alla Home
        </button>

        <h2 class="list-title">
            ${escapeHTML(category.icon)}
            ${escapeHTML(category.name)}
        </h2>

        <p class="list-subtitle">
            ${pendingItems.length} prodotti da acquistare
            · ${purchasedItems.length} nel carrello
        </p>

        <form
            class="add-item-card"
            onsubmit="handleAddItem(event)"
        >
            <input
                type="text"
                id="newItemName"
                placeholder="Cosa dobbiamo comprare?"
                maxlength="100"
                required
            >

            <input
                type="text"
                id="newItemNote"
                placeholder="Nota facoltativa: 350 gr minimo, confezione grande..."
                maxlength="150"
            >

            <div class="add-item-actions">
                <button class="primary-button" type="submit">
                    + Aggiungi
                </button>
            </div>
        </form>

        <div class="list-group-title">
            <span>DA ACQUISTARE</span>
            <span>${pendingItems.length}</span>
        </div>

        ${pendingHTML}

        <div class="list-group-title">
            <span>NEL CARRELLO</span>
            <span>${purchasedItems.length}</span>
        </div>

        ${purchasedHTML}

        ${
            purchasedItems.length
                ? `
                    <div style="text-align:right; margin-top:12px;">
                        <button
                            class="danger-button"
                            onclick="clearPurchasedItems('${category.id}')"
                        >
                            Svuota carrello
                        </button>
                    </div>
                `
                : ""
        }

        <div style="margin-top:25px;">
            <button
                class="secondary-button"
                onclick="completeShoppingSession('${category.id}')"
            >
                Completa e archivia questa lista
            </button>
        </div>
    `;
}

function handleAddItem(event) {
    event.preventDefault();

    const nameInput = document.getElementById("newItemName");
    const noteInput = document.getElementById("newItemNote");

    addItem(
        selectedCategoryId,
        nameInput.value,
        noteInput.value
    );
}


/* ---------------------------------------------------------
   11. ARCHIVIO
--------------------------------------------------------- */

function renderArchive() {
    if (appData.archive.length === 0) {
        return `
            <div class="section-heading">
                <div>
                    <h2>Archivio</h2>
                    <p>Le tue spese completate.</p>
                </div>
            </div>

            ${renderEmptyState(
                "Ancora nessuna spesa archiviata",
                "Quando completerai una lista, la ritroverai qui."
            )}
        `;
    }

    const archiveHTML = appData.archive.map(entry => {
        const purchasedCount = entry.items.filter(item => {
            return item.purchased;
        }).length;

        return `
            <div class="archive-card">
                <h3>
                    ${escapeHTML(entry.categoryIcon)}
                    ${escapeHTML(entry.categoryName)}
                </h3>

                <p>
                    ${formatDate(entry.completedAt)}
                    · ${entry.items.length} prodotti
                    · ${purchasedCount} acquistati
                </p>

                <button
                    class="secondary-button"
                    onclick="restoreArchiveEntry('${entry.id}')"
                >
                    Ripristina lista
                </button>
            </div>
        `;
    }).join("");

    return `
        <div class="section-heading">
            <div>
                <h2>Archivio</h2>
                <p>Le tue spese completate.</p>
            </div>
        </div>

        ${archiveHTML}
    `;
}


/* ---------------------------------------------------------
   12. GRUPPO
--------------------------------------------------------- */


function renderGroup() {

    const groupsHTML = userGroups.length
        ? userGroups.map(group => `
            <div class="info-card">

                <h3>${escapeHTML(group.name)}</h3>

                <p>
                    ${group.role === "owner" ? "Amministratore" : "Membro"}
                    ${group.id === activeGroupId ? " · Gruppo attivo" : ""}
                </p>

                ${group.id !== activeGroupId ? `
                    <button
                        class="secondary-button"
                        onclick="switchActiveGroup('${group.id}')"
                    >
                        Apri gruppo
                    </button>
                ` : ""}

                ${group.role !== "owner" ? `
                    <button
                        class="danger-button"
                        onclick="handleLeaveGroup('${group.id}')"
                    >
                        Abbandona gruppo
                    </button>
                ` : ""}

            </div>
        `).join("")
        : `
            <div class="info-card">
                <p>Non fai ancora parte di un gruppo.</p>
            </div>
        `;

    return `
        <div class="section-heading">
            <div>
                <h2>I tuoi gruppi</h2>
                <p>Organizza la spesa con le persone che scegli.</p>
            </div>
        </div>

        ${activeGroupId ? `
            <div class="info-card">

                <h3>Gruppo attivo: ${escapeHTML(activeGroupName)}</h3>

                <p>
                    Condividi questo codice per invitare altre persone:
                </p>

                <div style="
                    font-size:26px;
                    font-weight:700;
                    letter-spacing:4px;
                    margin:18px 0;
                ">
                    ${escapeHTML(activeGroupInviteCode)}
                </div>

                <button
                    class="primary-button"
                    onclick="copyGroupInviteCode()"
                >
                    Copia codice invito
                </button>

            </div>
        ` : ""}

        <div class="info-card">

            <h3>Crea un nuovo gruppo</h3>

            <p>
                Crea uno spazio privato per la tua famiglia,
                la seconda casa o qualsiasi altro gruppo.
            </p>

            <form class="group-form" onsubmit="handleCreateGroup(event)">

                <input
                    type="text"
                    id="newGroupName"
                    placeholder="Nome del gruppo"
                    maxlength="40"
                    required
                >

                <button class="primary-button" type="submit">
                    Crea gruppo
                </button>

            </form>

        </div>

        <div class="info-card">

            <h3>Entra in un gruppo</h3>

            <p>
                Inserisci il codice ricevuto da un altro membro.
            </p>

            <form class="group-form" onsubmit="handleJoinGroup(event)">

                <input
                    type="text"
                    id="joinGroupCode"
                    placeholder="Codice invito"
                    maxlength="8"
                    style="text-transform:uppercase;"
                    required
                >

                <button class="primary-button" type="submit">
                    Entra nel gruppo
                </button>

            </form>

        </div>

        <div class="section-heading">
            <div>
                <h2>Gruppi disponibili</h2>
                <p>I gruppi associati al tuo account.</p>
            </div>
        </div>

        ${groupsHTML}

        <div style="margin-top:25px;">

            <button
                class="danger-button"
                onclick="handleLogout()"
            >
                Esci dall'account
            </button>

        </div>
    `;
}



/* ---------------------------------------------------------
   13. AGGIUNTA CATEGORIA
--------------------------------------------------------- */


function showAddCategoryModal() {
    const modalContainer = document.getElementById("modalContainer");

    const iconGroups = [
        {
            name: "Spesa e alimentari",
            icons: ["🛒", "🛍️", "🍎", "🥖", "🥩", "🥛", "🧀", "🥕"]
        },
        {
            name: "Animali",
            icons: ["🐶", "🐱", "🐾", "🐰", "🐹", "🐦", "🐠", "🦴"]
        },
        {
            name: "Casa",
            icons: ["🏡", "🏠", "🛋️", "🪑", "🧹", "🧽", "🪴", "🔑"]
        },
        {
            name: "Tecnologia",
            icons: ["🔌", "💻", "📱", "🎧", "📷", "⌚", "🔋", "🖥️"]
        },
        {
            name: "Salute",
            icons: ["💊", "🩺", "🧴", "🩹", "🦷", "👓", "❤️", "🧼"]
        },
        {
            name: "Altro",
            icons: ["🎁", "✦", "⭐", "📦", "🚗", "✈️", "🎨", "⚽"]
        }
    ];

    modalContainer.innerHTML = `
        <div class="modal-overlay" onclick="closeModal(event)">
            <div class="modal-card" onclick="event.stopPropagation()">

                <h2>Nuova categoria</h2>

                <p>
                    Crea una nuova sezione per organizzare
                    i tuoi acquisti.
                </p>

                <form onsubmit="handleAddCategory(event)">

                    <input
                        type="text"
                        id="categoryName"
                        placeholder="Nome categoria"
                        maxlength="30"
                        required
                    >

                    <div class="icon-selector">
                        <label>Seleziona un'icona</label>

                        <div id="categoryIconGroups">
                            ${iconGroups.map(group => `
                                <div class="icon-group">
                                    <p>${group.name}</p>

                                    <div class="icon-grid">
                                        ${group.icons.map(icon => `
                                            <button
                                                type="button"
                                                class="icon-option"
                                                data-icon="${icon}"
                                                onclick="selectCategoryIcon('${icon}')"
                                            >
                                                ${icon}
                                            </button>
                                        `).join("")}
                                    </div>
                                </div>
                            `).join("")}
                        </div>

                        <input
                            type="hidden"
                            id="categoryIcon"
                            value="🛍️"
                        >
                    </div>

                    
                    <div class="category-color-selector">

                        <label>Scegli il colore</label>

                        <div class="color-options">

                            <button type="button" class="color-option selected"
                                data-color="yellow" onclick="selectCategoryColor('yellow')">
                                <span class="color-swatch color-yellow"></span>
                                <span>Giallo</span>
                            </button>

                            <button type="button" class="color-option"
                                data-color="pink" onclick="selectCategoryColor('pink')">
                                <span class="color-swatch color-pink"></span>
                                <span>Rosa</span>
                            </button>

                            <button type="button" class="color-option"
                                data-color="blue" onclick="selectCategoryColor('blue')">
                                <span class="color-swatch color-blue"></span>
                                <span>Azzurro</span>
                            </button>

                            <button type="button" class="color-option"
                                data-color="green" onclick="selectCategoryColor('green')">
                                <span class="color-swatch color-green"></span>
                                <span>Verde</span>
                            </button>

                            <button type="button" class="color-option"
                                data-color="purple" onclick="selectCategoryColor('purple')">
                                <span class="color-swatch color-purple"></span>
                                <span>Lilla</span>
                            </button>

                            <button type="button" class="color-option"
                                data-color="orange" onclick="selectCategoryColor('orange')">
                                <span class="color-swatch color-orange"></span>
                                <span>Pesca</span>
                            </button>

                        </div>

                        <input type="hidden" id="categoryColor" value="yellow">

                    </div>


                    <div class="modal-actions">

                        <button
                            type="button"
                            class="secondary-button"
                            onclick="closeModal()"
                        >
                            Annulla
                        </button>

                        <button class="primary-button" type="submit">
                            Crea categoria
                        </button>

                    </div>

                </form>
            </div>
        </div>
    `;

    // Seleziona inizialmente il sacchetto.
    selectCategoryIcon("🛍️");
}


/**
 * Seleziona il colore della nuova categoria.
 */
function selectCategoryColor(color) {

    document.getElementById("categoryColor").value = color;

    document.querySelectorAll(".color-option").forEach(button => {

        button.classList.toggle(
            "selected",
            button.dataset.color === color
        );

    });

}


/**
 * Imposta l'icona scelta dall'utente.
 */
function selectCategoryIcon(icon) {

    document.getElementById("categoryIcon").value = icon;

    document.querySelectorAll(".icon-option").forEach(button => {

        button.classList.toggle(
            "selected",
            button.dataset.icon === icon
        );

    });
}


function handleAddCategory(event) {
    event.preventDefault();

    const name = document.getElementById("categoryName").value.trim();
    const icon = document.getElementById("categoryIcon").value.trim();
    const color = document.getElementById("categoryColor").value;

    if (!name) {
        return;
    }

    const alreadyExists = appData.categories.some(category => {
        return category.name.toLowerCase() === name.toLowerCase();
    });

    if (alreadyExists) {
        alert("Esiste già una categoria con questo nome.");
        return;
    }

    appData.categories.push({
        id: createId(),
        name: name,
        icon: icon || "🛍️",
        color: color,
        order: appData.categories.length
    });

    persistData();
    closeModal();
    renderApp();
}


/* ---------------------------------------------------------
   14. MODAL
--------------------------------------------------------- */

function closeModal(event) {
    if (event && event.target !== event.currentTarget) {
        return;
    }

    document.getElementById("modalContainer").innerHTML = "";
}


/* ---------------------------------------------------------
   AUTENTICAZIONE FIREBASE
--------------------------------------------------------- */


function renderAuthentication() {

    document.getElementById("app").innerHTML = `

        <section class="auth-container">

            <div class="auth-card">

                <div class="auth-logo">
                    <div class="auth-icon">🛒</div>
                    <h1>Shopping List</h1>
                    <p>La tua spesa, sempre con te.</p>
                </div>

                <div class="auth-content">

                    <h2>Bentornato!</h2>

                    <p class="auth-description">
                        Accedi al tuo account per continuare.
                    </p>

                    <form onsubmit="handleLogin(event)">

                        <div class="auth-field">
                            <label for="loginEmail">Indirizzo email</label>
                            <input
                                type="email"
                                id="loginEmail"
                                placeholder="nome@esempio.it"
                                autocomplete="email"
                                required
                            >
                        </div>

                        <div class="auth-field">
                            <label for="loginPassword">Password</label>
                            <input
                                type="password"
                                id="loginPassword"
                                placeholder="Inserisci la password"
                                autocomplete="current-password"
                                required
                            >
                        </div>

                        <button class="auth-submit" type="submit">
                            Accedi
                        </button>

                    </form>

                    <p id="authMessage" class="auth-message"></p>

                    <div class="auth-divider">
                        <span>oppure</span>
                    </div>

                    <button
                        class="auth-register"
                        onclick="showRegistration()"
                    >
                        Crea un nuovo account
                    </button>

                    <button
                        class="auth-forgot"
                        onclick="handlePasswordReset()"
                    >
                        Password dimenticata?
                    </button>

                </div>

            </div>

            <p class="auth-footer">
                Shopping List · La spesa condivisa, senza complicazioni.
            </p>

        </section>

    `;

}



function showRegistration() {

    document.getElementById("app").innerHTML = `

        <section class="info-card">

            <h2>Crea il tuo account</h2>

            <form onsubmit="handleRegistration(event)">

                <input
                    type="email"
                    id="registerEmail"
                    placeholder="Indirizzo email"
                    autocomplete="email"
                    required
                >

                <input
                    type="password"
                    id="registerPassword"
                    placeholder="Password (almeno 6 caratteri)"
                    autocomplete="new-password"
                    minlength="6"
                    required
                >

                <button class="primary-button" type="submit">
                    Registrati
                </button>

            </form>

            <button
                class="secondary-button"
                onclick="renderAuthentication()"
            >
                Torna all'accesso
            </button>

            <p id="authMessage"></p>

        </section>

    `;

}


async function handleLogin(event) {

    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {

        await firebaseAuth.signInWithEmailAndPassword(
            email,
            password
        );

    } catch (error) {

        document.getElementById("authMessage").textContent =
            "Accesso non riuscito: " + error.message;

    }

}


async function handleRegistration(event) {

    event.preventDefault();

    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    try {

        await firebaseAuth.createUserWithEmailAndPassword(
            email,
            password
        );

    } catch (error) {

        document.getElementById("authMessage").textContent =
            "Registrazione non riuscita: " + error.message;

    }

}


async function handlePasswordReset() {

    const email = document.getElementById("loginEmail")?.value.trim();

    if (!email) {

        alert("Inserisci prima il tuo indirizzo email.");

        return;

    }

    try {

        await firebaseAuth.sendPasswordResetEmail(email);

        alert("Ti abbiamo inviato un'email per reimpostare la password.");

    } catch (error) {

        alert("Impossibile inviare l'email: " + error.message);

    }

}


async function handleLogout() {

    await firebaseAuth.signOut();

}


/* ---------------------------------------------------------
   CONTROLLO SESSIONE FIREBASE
--------------------------------------------------------- */

firebaseAuth.onAuthStateChanged(async user => {

    appInitialized = false;

    if (activeGroupUnsubscribe) {
        activeGroupUnsubscribe();
        activeGroupUnsubscribe = null;
    }

    if (!user) {

        currentUser = null;
        activeGroupId = null;
        userGroups = [];

        renderAuthentication();

        return;

    }

    await initializeUserWorkspace(user);

});


/* ---------------------------------------------------------
   15. RENDER PRINCIPALE
--------------------------------------------------------- */

function renderApp() {
    const app = document.getElementById("app");

    switch (Router.currentPage) {
        case "home":
            app.innerHTML = renderHome();
            break;

        case "lists":
            app.innerHTML = renderLists();
            break;

        case "category":
            app.innerHTML = renderCategory();
            break;

        case "archive":
            app.innerHTML = renderArchive();
            break;

        case "group":
            app.innerHTML = renderGroup();
            break;

        default:
            Router.currentPage = "home";
            app.innerHTML = renderHome();
    }

    if (Router.currentPage === "home") {
        initHomeCategoryDrag();
    }

    document.querySelectorAll(".nav-button").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === Router.currentPage
        );
    });
}


/* ---------------------------------------------------------
   16. EVENTI NAVIGAZIONE
--------------------------------------------------------- */

document.querySelectorAll(".nav-button").forEach(button => {

    button.addEventListener("click", () => {

        if (!appInitialized) return;

        Router.navigate(button.dataset.page);

    });

});


document.getElementById("groupButton").addEventListener("click", () => {

    if (!appInitialized) return;

    Router.navigate("group");

});



/* =========================================================
   SERVICE WORKER E AGGIORNAMENTI
========================================================= */

if ("serviceWorker" in navigator) {

    window.addEventListener("load", async () => {

        try {

            const registration = await navigator.serviceWorker.register(
                "./service-worker.js"
            );

            // Controlla se sul server esiste una nuova versione.
            await registration.update();

            console.log("Service Worker attivo.");

        } catch (error) {

            console.error(
                "Registrazione Service Worker non riuscita:",
                error
            );

        }

    });

}




/* ---------------------------------------------------------
   MODALITÀ GESTIONE CATEGORIE
--------------------------------------------------------- */

function toggleCategoryManagement() {

    categoryManagementMode = !categoryManagementMode;

    renderApp();

}

/* ---------------------------------------------------------
   CLIC SU ELIMINA CATEGORIA
--------------------------------------------------------- */

/* ---------------------------------------------------------
   ELIMINAZIONE CATEGORIA
--------------------------------------------------------- */

function handleCategoryDeleteClick(event, categoryId) {

    // Evita di aprire la categoria cliccando su Elimina.
    event.stopPropagation();

    const category = getCategory(categoryId);

    if (!category) return;


    // Recupera tutti i prodotti della categoria.
    const categoryItems = getCategoryItems(categoryId);


    // Impedisce l'eliminazione se ci sono prodotti.
    if (categoryItems.length > 0) {

        alert(
            `Non puoi eliminare la categoria "${category.name}" perché contiene ${categoryItems.length} prodotti.\n\nPrima devi spostare o eliminare tutti i prodotti.`
        );

        return;
    }


    // Richiede conferma prima dell'eliminazione.
    const confirmed = window.confirm(
        `Vuoi eliminare definitivamente la categoria "${category.name}"?`
    );

    if (!confirmed) return;


    // Rimuove la categoria.
    appData.categories = appData.categories.filter(item => {
        return item.id !== categoryId;
    });


    // Salva le modifiche.
    persistData();


    // Aggiorna la Home.
    renderApp();

}