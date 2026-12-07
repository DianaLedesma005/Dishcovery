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

        //these have been added throughout so that prefrences.js could use the card builder
        if (recipeGrid) {
            populateFilterOptions();
            displayRecipes(allRecipes);
            updateResultText(allRecipes.length);
        }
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
    if (!recipeGrid) return;
    populateSelect(countryFilter, "country", "All countries");
    populateSelect(regionFilter, "region", "All regions");
    populateSelect(cuisineFilter, "cuisine", "All cuisines");
}

function populateSelect(selectElement, property, defaultLabel) {
    const values = [...new Set(allRecipes.map(recipe => recipe[property]))]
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
    const searchTerm = searchInput.value.trim().toLowerCase();
    const country = countryFilter.value;
    const region = regionFilter.value;
    const cuisine = cuisineFilter.value;
    const diet = dietFilter.value;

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
        const matchesDiet = !diet || (recipe.dietaryTags || []).includes(diet);

        return matchesSearch && matchesCountry && matchesRegion &&
            matchesCuisine && matchesDiet;
    });

    displayRecipes(filteredRecipes);
    updateResultText(filteredRecipes.length);
    updateActiveFilterText();
}


function displayRecipes(recipes, targetGrid = recipeGrid) {
    targetGrid.innerHTML = "";
    recipes.forEach(recipe => {
        const card = document.createElement("article");
        card.className = "recipe-card";
        if (targetGrid === recipeGrid) {
            emptyState?.classList.toggle("hidden", recipes.length !== 0);
            recipeGrid.classList.toggle("hidden", recipes.length === 0);
        }
        //added so the code knows what recipe is actually what.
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
            imageWrap.style.background = "linear-gradient(135deg, #E8DCCB, #A3B18A)";
        };

        const country = document.createElement("span");
        country.className = "recipe-country";
        country.textContent = recipe.country;

        imageWrap.append(image, country);

        const body = document.createElement("div");
        body.className = "recipe-card-body";

        const meta = document.createElement("div");
        meta.className = "recipe-meta";
        meta.textContent = `${recipe.cuisine} · ${recipe.region}`;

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

        // SAVE RECIPE BUTTON, eva this is for you
        const saveButton = document.createElement("button");
        saveButton.className = "save-recipe-button";
        saveButton.type = "button";

        // Show whether the recipe is already saved.
        updateFavoriteButton(saveButton, recipe.id);

        // Handle favorite button clicks.
        saveButton.addEventListener("click", () => {
            if (isFavorite(recipe.id)) {
                removeFavorite(recipe.id);
            } else {
                saveFavorite(recipe);
            }
            updateFavoriteButton(saveButton, recipe.id);
            // Refresh the Favorites page after removing a recipe.
            if (window.location.pathname.endsWith("favorites.html")) {
                window.refreshFavorites();
            }

        });
        // FIVE-STAR RATING CONTROL, eva this part is also for you
        const ratingSection = document.createElement("div");
        ratingSection.className = "recipe-rating";
        ratingSection.setAttribute("aria-label", `Rate ${recipe.name} out of five stars`);

        const ratingLabel = document.createElement("span");
        ratingLabel.className = "rating-label";
        ratingLabel.textContent = "Your rating";
 
        const stars = document.createElement("div");
        stars.className = "rating-stars";

        // Create five individual star buttons.
        for (let star = 1; star <= 5; star++) {
            const starButton = document.createElement("button");
            starButton.className = "rating-star";
            starButton.type = "button";
            starButton.textContent = "★";
            starButton.setAttribute("aria-label", `${star} out of 5 stars`);

            // Intentionally no click handler: rating logic is not part of this module. (Find in favorites.js)
            stars.appendChild(starButton);
        }

        ratingSection.append(ratingLabel, stars);
        displayRating(stars, recipe.id);

        // all the way up until here eva, just marking it down for you lol

        const bottom = document.createElement("div");
        bottom.className = "recipe-card-bottom";

        const time = document.createElement("span");
        time.className = "recipe-time";
        time.textContent = `◷ ${Number(recipe.prepTime) + Number(recipe.cookTime)} min total`;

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
        // Add the save button and rating section to each recipe card.
        body.append(meta, title, description, tags, saveButton, ratingSection, bottom);
        card.append(imageWrap, body);
        targetGrid.appendChild(card);
    });
}

function updateResultText(count) {
    resultCount.textContent = `${count} ${count === 1 ? "dish" : "dishes"} found`;
}

function updateActiveFilterText() {
    const active = [];
    if (countryFilter.value) active.push(countryFilter.value);
    if (regionFilter.value) active.push(regionFilter.value);
    if (cuisineFilter.value) active.push(cuisineFilter.value);
    if (dietFilter.value) active.push(dietFilter.value);
    if (searchInput.value.trim()) active.push(`"${searchInput.value.trim()}"`);

    activeFilterText.textContent = active.length
        ? `Filters: ${active.join(" · ")}`
        : "Showing all dishes";
}

function clearFilters() {
    searchInput.value = "";
    countryFilter.value = "";
    regionFilter.value = "";
    cuisineFilter.value = "";
    dietFilter.value = "";
    filterRecipes();
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(() => toast.classList.remove("show"), 2500);
}

// Event listeners
searchInput?.addEventListener("input", filterRecipes);
[countryFilter, regionFilter, cuisineFilter, dietFilter].forEach(select => {
    select?.addEventListener("change", filterRecipes);
});

document.getElementById("clearFilters")?.addEventListener("click", clearFilters);
document.getElementById("emptyClearButton")?.addEventListener("click", clearFilters);

// Cuisine chips set the cuisine dropdown and jump to Explore.
document.querySelectorAll(".cuisine-chip").forEach(button => {
    button.addEventListener("click", () => {
        cuisineFilter.value = button.dataset.cuisine;
        filterRecipes();
        document.getElementById("explore").scrollIntoView({ behavior: "smooth" });
    });
});

// Small-screen navigation.
const mobileMenuButton = document.getElementById("mobileMenuButton");
const mainNav = document.querySelector(".main-nav");

mobileMenuButton.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    mobileMenuButton.setAttribute("aria-expanded", String(isOpen));
});

mainNav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        mobileMenuButton.setAttribute("aria-expanded", "false");
    });
});

// // Start the application.
// loadRecipes().then(() => {
//     window.updateAllRatings();
// });
if (recipeGrid || document.getElementById("random-recipe-results")) {
    loadRecipes().then(() => {
        window.updateAllRatings?.();
    });
}

//widening the scope :)
window.displayRecipes = displayRecipes;
window.allRecipes = allRecipes;