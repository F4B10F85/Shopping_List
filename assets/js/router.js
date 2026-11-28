
const Router = {
    currentPage: "home",

    /**
     * Apre una pagina dell'app.
     */
    navigate(page) {
        this.currentPage = page;

        document.querySelectorAll(".nav-button").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.page === page
            );
        });

        renderApp();
    },

    /**
     * Torna alla home.
     */
    home() {
        this.navigate("home");
    }
};
