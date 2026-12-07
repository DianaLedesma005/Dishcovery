
"use strict";

// =========================================================
// DISHCOVERY — FAVORITES AND RATINGS
// =========================================================

// Get saved recipes from local storage.
function getFavorites() {
    try {
        return JSON.parse(localStorage.getItem("favorites")) || [];
    } catch (error) {
        console.error("Could not read favorites:", error);
        return [];
    }
}

// Save a recipe to favorites.
function saveFavorite(recipe) {
    const favorites = getFavorites();

    // Prevent duplicate recipes. Compare IDs as strings.
    const alreadySaved = favorites.some(
        favorite => String(favorite.id) === String(recipe.id)
    );

    if (alreadySaved) return;

    favorites.push(recipe);
    localStorage.setItem("favorites", JSON.stringify(favorites));
}

// Remove a recipe from favorites.
function removeFavorite(recipeId) {
    const favorites = getFavorites();

    const updatedFavorites = favorites.filter(
        recipe => String(recipe.id) !== String(recipeId)
    );

    localStorage.setItem("favorites", JSON.stringify(updatedFavorites));
}

// Update the appearance of a Save button.
function updateFavoriteButton(button, recipeId) {
    if (!button) return;

    const saved = isFavorite(recipeId);

    button.textContent = saved
        ? "♥ Saved to favorites"
        : "♡ Save recipe";

    button.classList.toggle("saved", saved);

    button.setAttribute(
        "aria-label",
        saved ? "Remove from favorites" : "Save to favorites"
    );
}

// Check whether a recipe is saved.
function isFavorite(recipeId) {
    return getFavorites().some(
        favorite => String(favorite.id) === String(recipeId)
    );
}

// Save or update a recipe rating.
function saveRating(recipeId, rating) {
    let ratings = [];

    try {
        ratings = JSON.parse(localStorage.getItem("ratings")) || [];
    } catch (error) {
        console.error("Could not read ratings:", error);
    }

    const existingRating = ratings.find(
        item => String(item.id) === String(recipeId)
    );

    if (existingRating) {
        existingRating.rating = rating;
    } else {
        ratings.push({
            id: recipeId,
            rating: rating
        });
    }

    localStorage.setItem("ratings", JSON.stringify(ratings));
}

// Get a recipe's saved rating.
function getRating(recipeId) {
    let ratings = [];

    try {
        ratings = JSON.parse(localStorage.getItem("ratings")) || [];
    } catch (error) {
        console.error("Could not read ratings:", error);
    }

    const recipe = ratings.find(
        item => String(item.id) === String(recipeId)
    );

    return recipe ? Number(recipe.rating) : 0;
}

// Display the saved rating on a group of stars.
function displayRating(starsContainer, recipeId) {
    if (!starsContainer) return;

    const rating = getRating(recipeId);

    [...starsContainer.children].forEach((star, index) => {
        star.classList.toggle("selected", index < rating);
        star.setAttribute("aria-pressed", String(index < rating));
    });
}

// Update ratings on all currently displayed recipe cards.
function updateAllRatings() {
    document.querySelectorAll(".recipe-card").forEach(card => {
        const recipeId = card.dataset.id;
        const starsContainer = card.querySelector(".rating-stars");

        if (!starsContainer) return;

        displayRating(starsContainer, recipeId);
    });
}

// Handle clicks on rating stars.
document.addEventListener("click", event => {
    const starButton = event.target.closest(".rating-star");

    if (!starButton) return;

    const starsContainer = starButton.closest(".rating-stars");
    const recipeCard = starButton.closest(".recipe-card");

    if (!starsContainer || !recipeCard) return;

    const rating =
        [...starsContainer.children].indexOf(starButton) + 1;

    const recipeId = recipeCard.dataset.id;

    if (!recipeId) {
        console.error("Recipe ID is missing!");
        return;
    }

    saveRating(recipeId, rating);
    displayRating(starsContainer, recipeId);
});

document.addEventListener("DOMContentLoaded", updateAllRatings);

// Make favorite and rating functions available to other scripts.
window.getFavorites = getFavorites;
window.saveFavorite = saveFavorite;
window.removeFavorite = removeFavorite;
window.isFavorite = isFavorite;
window.saveRating = saveRating;
window.getRating = getRating;
window.displayRating = displayRating;
window.updateAllRatings = updateAllRatings;
window.updateFavoriteButton = updateFavoriteButton;


// =========================================================
// FAVORITES PAGE
// =========================================================

const favoriteGrid = document.getElementById("favoriteRecipeGrid");
const favoriteSearch = document.getElementById("favoriteSearch");
const favoriteCuisineFilter =
    document.getElementById("favoriteCuisineFilter");
const favoriteSort = document.getElementById("favoriteSort");
const activeFavoriteFilter =
    document.getElementById("activeFavoriteFilter");
const emptyFavorites = document.getElementById("emptyFavorites");
const noFavoriteResults = document.getElementById("noFavoriteResults");
const clearFavoriteFiltersButton =
    document.getElementById("clearFavoriteFilters");
const resetFavoriteSearchButton =
    document.getElementById("resetFavoriteSearch");

let favoriteRecipes = [];

// Initialize the Favorites page.
function initializeFavoritesPage() {
    if (!favoriteGrid) return;

    favoriteRecipes = getFavorites();

    populateFavoriteCuisineOptions();
    filterFavorites();
}

// Populate the cuisine dropdown using saved recipes.
function populateFavoriteCuisineOptions() {
    if (!favoriteCuisineFilter) return;

    const cuisines = [
        ...new Set(
            favoriteRecipes
                .map(recipe => recipe.cuisine)
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b));

    favoriteCuisineFilter.innerHTML =
        '<option value="">All cuisines</option>';

    cuisines.forEach(cuisine => {
        const option = document.createElement("option");
        option.value = cuisine;
        option.textContent = cuisine;
        favoriteCuisineFilter.appendChild(option);
    });
}

// Filter and sort saved recipes.
function filterFavorites() {
    if (!favoriteGrid) return;

    const searchTerm =
        favoriteSearch?.value.trim().toLowerCase() || "";

    const cuisine = favoriteCuisineFilter?.value || "";
    const sortType = favoriteSort?.value || "recent";

    let filteredRecipes = favoriteRecipes.filter(recipe => {
        const searchableText = [
            recipe.name,
            recipe.country,
            recipe.region,
            recipe.cuisine,
            recipe.description,
            ...(recipe.ingredients || []),
            ...(recipe.dietaryTags || [])
        ].join(" ").toLowerCase();

        const matchesSearch =
            !searchTerm || searchableText.includes(searchTerm);

        const matchesCuisine =
            !cuisine || recipe.cuisine === cuisine;

        return matchesSearch && matchesCuisine;
    });

    // Sort alphabetically.
    if (sortType === "name") {
        filteredRecipes.sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    }

    // Sort by highest rating.
    else if (sortType === "rating") {
        filteredRecipes.sort((a, b) =>
            getRating(b.id) - getRating(a.id)
        );
    }

    // Most recently added first.
    else {
        filteredRecipes.reverse();
    }

    displayFavoriteRecipes(filteredRecipes);
    updateActiveFavoriteFilter();
}

// Display filtered favorite recipes.
function displayFavoriteRecipes(recipes) {
    if (!favoriteGrid) return;

    const hasFavorites = favoriteRecipes.length > 0;
    const hasResults = recipes.length > 0;

    emptyFavorites?.classList.toggle("hidden", hasFavorites);

    noFavoriteResults?.classList.toggle(
        "hidden",
        !hasFavorites || hasResults
    );

    favoriteGrid.classList.toggle("hidden", !hasResults);

    // Reuse the recipe card generator from explore.js.
    if (typeof window.displayRecipes === "function") {
        window.displayRecipes(recipes, favoriteGrid);
    }

    window.updateAllRatings?.();
}

// Update the text showing active filters.
function updateActiveFavoriteFilter() {
    if (!activeFavoriteFilter) return;

    const active = [];

    if (favoriteSearch?.value.trim()) {
        active.push(`"${favoriteSearch.value.trim()}"`);
    }

    if (favoriteCuisineFilter?.value) {
        active.push(favoriteCuisineFilter.value);
    }

    activeFavoriteFilter.textContent = active.length
        ? `Filters: ${active.join(" · ")}`
        : "Showing all saved dishes";
}

// Refresh the Favorites page after saving or removing a recipe.
function refreshFavorites() {
    if (!favoriteGrid) return;

    favoriteRecipes = getFavorites();

    populateFavoriteCuisineOptions();
    filterFavorites();
}

// Clear only the Favorites page filters.
function clearFavoriteFilters() {
    if (!favoriteGrid) return;

    if (favoriteSearch) favoriteSearch.value = "";
    if (favoriteCuisineFilter) favoriteCuisineFilter.value = "";
    if (favoriteSort) favoriteSort.value = "recent";

    filterFavorites();
}

// Clear the Favorites search field.
function resetFavoriteSearch() {
    if (!favoriteGrid) return;

    if (favoriteSearch) favoriteSearch.value = "";

    filterFavorites();
}

// Favorites page event listeners.
favoriteSearch?.addEventListener("input", filterFavorites);

favoriteCuisineFilter?.addEventListener(
    "change",
    filterFavorites
);

favoriteSort?.addEventListener(
    "change",
    filterFavorites
);

clearFavoriteFiltersButton?.addEventListener(
    "click",
    clearFavoriteFilters
);

resetFavoriteSearchButton?.addEventListener(
    "click",
    resetFavoriteSearch
);

// Initialize the page after the HTML has loaded.
document.addEventListener("DOMContentLoaded", initializeFavoritesPage);

// Make the refresh function available to explore.js.
window.refreshFavorites = refreshFavorites;
