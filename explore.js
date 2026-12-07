
// =========================================================
// DISHCOVERY — EXPLORE PAGE
// =========================================================

"use strict";

let allRecipes = [];

const recipeGrid = document.getElementById("recipeGrid");
const searchInput = document.getElementById("recipeSearch");
const countryFilter = document.getElementById("countryFilter");
const regionFilter = document.getElementById("regionFilter");
const cuisineFilter = document.getElementById("cuisineFilter");
const dietFilter = document.getElementById("dietFilter");
const resultCount = document.getElementById("resultCount");
const activeFilterText = document.getElementById("activeFilterText");
const emptyState = document.getElementById("emptyState");
const toast = document.getElementById("toast");

// Load recipe data from the local JSON file.
async function loadRecipes() {
    try {
        const response = await fetch("data/recipes.json");

        if (!response.ok) {
            throw new Error(`Could not load recipes.json (${response.status})`);
        }

        allRecipes = await response.json();
        window.allRecipes = allRecipes;

        if (recipeGrid) {
            populateFilterOptions();
            displayRecipes(allRecipes);
            updateResultText(allRecipes.length);
        }

        // Let other pages and scripts know the recipes are ready.
        window.dispatchEvent(new Event("dishcovery:recipes-loaded"));

    } catch (error) {
        console.error("Recipe loading error:", error);

        if (recipeGrid) {
            recipeGrid.innerHTML = `
                <div class="loading-state">
                    <h3>We couldn't load the recipes.</h3>
                    <p>Open this project with Live Server and make sure data/recipes.json exists.</p>
                </div>`;
        }

        if (resultCount) {
            resultCount.textContent = "Recipes unavailable";
        }
    }
}

// Fill the country, region, and cuisine dropdowns from the JSON data.
function populateFilterOptions() {
    populateSelect(countryFilter, "country", "All countries");
    populateSelect(regionFilter, "region", "All regions");
    populateSelect(cuisineFilter, "cuisine", "All cuisines");
}

function populateSelect(selectElement, property, defaultLabel) {
    if (!selectElement) return;

    const values = [...new Set(
        allRecipes.map(recipe => recipe[property])
    )]
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));

    selectElement.innerHTML = `<option value="">${defaultLabel}</option>`;

    values.forEach(value => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        selectElement.appendChild(option);
    });
}

// Return recipes that match the search text and selected filters.
function filterRecipes() {
    if (!searchInput || !recipeGrid) return;

    const searchTerm = searchInput.value.trim().toLowerCase();
    const country = countryFilter?.value || "";
    const region = regionFilter?.value || "";
    const cuisine = cuisineFilter?.value || "";
    const diet = dietFilter?.value || "";

    const filteredRecipes = allRecipes.filter(recipe => {
        const searchableText = [
            recipe.name,
            recipe.country,
            recipe.region,
            recipe.cuisine,
            recipe.description,
            ...(recipe.ingredients || [])
        ].join(" ").toLowerCase();

        const matchesSearch = !searchTerm || searchableText.includes(searchTerm);
        const matchesCountry = !country || recipe.country === country;
        const matchesRegion = !region || recipe.region === region;
        const matchesCuisine = !cuisine || recipe.cuisine === cuisine;
        const matchesDiet = !diet ||
            (recipe.dietaryTags || []).some(tag =>
                tag.toLowerCase() === diet.toLowerCase()
            );

        return matchesSearch && matchesCountry && matchesRegion &&
            matchesCuisine && matchesDiet;
    });

    displayRecipes(filteredRecipes);
    updateResultText(filteredRecipes.length);
    updateActiveFilterText();
}

// Create recipe cards.
function displayRecipes(recipes, targetGrid = recipeGrid) {
    if (!targetGrid) return;

    targetGrid.innerHTML = "";

    if (targetGrid === recipeGrid) {
        emptyState?.classList.toggle("hidden", recipes.length !== 0);
        recipeGrid.classList.toggle("hidden", recipes.length === 0);
    }

    recipes.forEach(recipe => {
        const card = document.createElement("article");
        card.className = "recipe-card";
        card.dataset.id = recipe.id;

        const imageWrap = document.createElement("div");
        imageWrap.className = "recipe-image-wrap";

        const image = document.createElement("img");
        image.className = "recipe-image";
        image.src = recipe.image;
        image.alt = recipe.imageAlt || recipe.name;
        image.loading = "lazy";

        image.onerror = function () {
            this.style.display = "none";
            imageWrap.style.background =
                "linear-gradient(135deg, #E8DCCB, #A3B18A)";
        };

        const country = document.createElement("span");
        country.className = "recipe-country";
        country.textContent = recipe.country || "";

        imageWrap.append(image, country);

        const body = document.createElement("div");
        body.className = "recipe-card-body";

        const meta = document.createElement("div");
        meta.className = "recipe-meta";
        meta.textContent =
            `${recipe.cuisine || ""} · ${recipe.region || ""}`;

        const title = document.createElement("h3");
        title.textContent = recipe.name;

        const description = document.createElement("p");
        description.className = "recipe-description";
        description.textContent = recipe.description || "";

        const tags = document.createElement("div");
        tags.className = "diet-tags";

        (recipe.dietaryTags || []).slice(0, 3).forEach(tag => {
            const tagElement = document.createElement("span");
            tagElement.className = "diet-tag";
            tagElement.textContent = tag;
            tags.appendChild(tagElement);
        });

        // SAVE RECIPE BUTTON
        const saveButton = document.createElement("button");
        saveButton.className = "save-recipe-button";
        saveButton.type = "button";

        if (typeof window.updateFavoriteButton === "function") {
            window.updateFavoriteButton(saveButton, recipe.id);
        }

        saveButton.addEventListener("click", () => {
            if (window.isFavorite(recipe.id)) {
                window.removeFavorite(recipe.id);
            } else {
                window.saveFavorite(recipe);
            }

            window.updateFavoriteButton(saveButton, recipe.id);

            // Refresh the Favorites page after changing a saved recipe.
            if (typeof window.refreshFavorites === "function") {
                window.refreshFavorites();
            }

            showToast(
                window.isFavorite(recipe.id)
                    ? "Added to your favorites!"
                    : "Removed from your favorites."
            );
        });

        // FIVE-STAR RATING CONTROL
        const ratingSection = document.createElement("div");
        ratingSection.className = "recipe-rating";
        ratingSection.setAttribute(
            "aria-label",
            `Rate ${recipe.name} out of five stars`
        );

        const ratingLabel = document.createElement("span");
        ratingLabel.className = "rating-label";
        ratingLabel.textContent = "Your rating";

        const stars = document.createElement("div");
        stars.className = "rating-stars";

        for (let star = 1; star <= 5; star++) {
            const starButton = document.createElement("button");
            starButton.className = "rating-star";
            starButton.type = "button";
            starButton.textContent = "★";
            starButton.setAttribute("aria-label", `${star} out of 5 stars`);

            stars.appendChild(starButton);
        }

        ratingSection.append(ratingLabel, stars);

        if (typeof window.displayRating === "function") {
            window.displayRating(stars, recipe.id);
        }

        // RECIPE TIME
        const bottom = document.createElement("div");
        bottom.className = "recipe-card-bottom";

        const time = document.createElement("span");
        time.className = "recipe-time";

        const totalTime =
            Number(recipe.prepTime || 0) + Number(recipe.cookTime || 0);

        time.textContent = `◷ ${totalTime} min total`;

        // VIEW RECIPE BUTTON
        const viewButton = document.createElement("button");
        viewButton.className = "view-recipe";
        viewButton.type = "button";
        viewButton.textContent = "View recipe →";

        viewButton.addEventListener("click", () => {
            if (window.RecipeDetails) {
                window.RecipeDetails.open(recipe);
            }
        });

        bottom.append(time, viewButton);

        body.append(
            meta,
            title,
            description,
            tags,
            saveButton,
            ratingSection,
            bottom
        );

        card.append(imageWrap, body);
        targetGrid.appendChild(card);
    });
}

function updateResultText(count) {
    if (!resultCount) return;

    resultCount.textContent =
        `${count} ${count === 1 ? "dish" : "dishes"} found`;
}

function updateActiveFilterText() {
    if (!activeFilterText) return;

    const active = [];

    if (countryFilter?.value) active.push(countryFilter.value);
    if (regionFilter?.value) active.push(regionFilter.value);
    if (cuisineFilter?.value) active.push(cuisineFilter.value);
    if (dietFilter?.value) active.push(dietFilter.value);

    if (searchInput?.value.trim()) {
        active.push(`"${searchInput.value.trim()}"`);
    }

    activeFilterText.textContent = active.length
        ? `Filters: ${active.join(" · ")}`
        : "Showing all dishes";
}

// Clear only the Explore page filters.
function clearExploreFilters() {
    if (!searchInput || !recipeGrid) return;

    searchInput.value = "";

    if (countryFilter) countryFilter.value = "";
    if (regionFilter) regionFilter.value = "";
    if (cuisineFilter) cuisineFilter.value = "";
    if (dietFilter) dietFilter.value = "";

    filterRecipes();
}

function showToast(message) {
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    window.setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

// Explore page event listeners.
searchInput?.addEventListener("input", filterRecipes);

[countryFilter, regionFilter, cuisineFilter, dietFilter].forEach(select => {
    select?.addEventListener("change", filterRecipes);
});

document.getElementById("clearFilters")
    ?.addEventListener("click", clearExploreFilters);

document.getElementById("emptyClearButton")
    ?.addEventListener("click", clearExploreFilters);

// Cuisine chips set the cuisine dropdown and jump to Explore.
document.querySelectorAll(".cuisine-chip").forEach(button => {
    button.addEventListener("click", () => {
        if (!cuisineFilter) return;

        cuisineFilter.value = button.dataset.cuisine;
        filterRecipes();

        document.getElementById("explore")
            ?.scrollIntoView({ behavior: "smooth" });
    });
});

// Small-screen navigation.
const mobileMenuButton = document.getElementById("mobileMenuButton");
const mainNav = document.querySelector(".main-nav");

mobileMenuButton?.addEventListener("click", () => {
    if (!mainNav) return;

    const isOpen = mainNav.classList.toggle("open");
    mobileMenuButton.setAttribute("aria-expanded", String(isOpen));
});

mainNav?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        mobileMenuButton?.setAttribute("aria-expanded", "false");
    });
});

// Load recipes on pages that use recipe cards or random recipe discovery.
if (recipeGrid || document.getElementById("random-recipe-results")) {
    loadRecipes().then(() => {
        window.updateAllRatings?.();
    });
}

// Make these functions available to other page scripts.
window.displayRecipes = displayRecipes;
window.allRecipes = allRecipes;
window.showToast = showToast;
