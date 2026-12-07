
"use strict";

// =========================================================
// DISHCOVERY — SHARED NAVIGATION
// =========================================================

document.addEventListener("DOMContentLoaded", function () {

    const header = document.querySelector("#site-header");
    const footer = document.querySelector("#site-footer");

    const currentPage =
        window.location.pathname.split("/").pop() || "explore.html";

    const navPages = [
        { label: "Home", href: "explore.html#home", page: "explore.html" },
        { label: "Explore", href: "explore.html#explore", page: "explore.html" },
        { label: "Cuisines", href: "explore.html#cuisines", page: "explore.html" },
        { label: "Favorites", href: "favorites.html", page: "favorites.html" },
        { label: "Meal Planner", href: "planner.html", page: "planner.html" },
        { label: "My Preferences", href: "preferences.html", page: "preferences.html" }
    ];

    // Build the navigation.
    if (header) {

        let linksHtml = "";

        navPages.forEach(function (page) {

            const activeClass =
                currentPage === page.page ? "active" : "";

            linksHtml += `
                <li>
                    <a href="${page.href}" class="${activeClass}">
                        ${page.label}
                    </a>
                </li>
            `;
        });

        header.innerHTML = `
            <nav class="navbar">
                <div class="container nav-inner">

                    <a href="explore.html#home" class="nav-brand">
                        Dishcovery
                    </a>

                    <ul class="nav-links">
                        ${linksHtml}
                    </ul>

                </div>
            </nav>
        `;
    }

    // Use the required project footer text.
    if (footer) {
        footer.innerHTML = `
            <div class="footer">
                <div class="container">
                    <p>ITC 320 Final Project - Group 2</p>
                </div>
            </div>
        `;
    }

});
