//Get saved recipes from local storage
function getFavorites()
{
    return JSON.parse(localStorage.getItem("favorites")) || [];
}

function saveFavorite(recipe)
{
    const favorites = getFavorites();
    //prevent duplicate recipes
    const alreadySaved = favorites.some(favorite => favorite.id === recipe.id);
    if (alreadySaved) return;
    favorites.push(recipe);
    localStorage.setItem("favorites", JSON.stringify(favorites));
}

function removeFavorite(recipeId)
{
    const favorites = getFavorites();
    const updatedFavorites = favorites.filter(recipe => recipe.id !== recipeId);
    localStorage.setItem("favorites", JSON.stringify(updatedFavorites));
}

function updateFavoriteButton(button, recipeId)
{
    const saved = isFavorite(recipeId);
    button.textContent = saved ? "♥ Saved to favorites" : "♡ Save recipe";
    button.classList.toggle("saved", saved);
    button.setAttribute(
        "aria-label",
        saved ? "Remove from favorites" : "Save to favorites"
    );
}

function isFavorite(recipeId)
{
    return getFavorites().some(favorite => favorite.id === recipeId);
}

function saveRating(recipeId, rating)
{
    const ratings = JSON.parse(localStorage.getItem("ratings")) || [];
    const existingRating = ratings.find(item => item.id === recipeId);
    if (existingRating)
    {
        existingRating.rating = rating;
    }
    else
    {
        ratings.push({id: recipeId, rating: rating});
    }
    localStorage.setItem("ratings", JSON.stringify(ratings));
}

function getRating(recipeId)
{
    const ratings = JSON.parse(localStorage.getItem("ratings")) || [];
    const recipe = ratings.find(item => String(item.id) === String(recipeId));
    return recipe ? recipe.rating : 0;
}

function displayRating(starsContainer, recipeId)
{
    const rating = getRating(recipeId);
    [...starsContainer.children].forEach((star, index) => {star.classList.toggle("selected", index < rating);});
}
function updateAllRatings()
{
    document.querySelectorAll(".recipe-card").forEach(card =>
    {
        const recipeId = card.dataset.id;
        const starsContainer = card.querySelector(".rating-stars");
        if (!starsContainer) return;
        const rating = getRating(recipeId);
        [...starsContainer.children].forEach((star, index) => {star.classList.toggle("selected", index < rating);});
    });
}

document.addEventListener("click", (event) =>
{
    const starButton = event.target.closest(".rating-star");
    if (!starButton) return;
    const starsContainer = starButton.closest(".rating-stars");
    const recipeCard = starButton.closest(".recipe-card");
    if (!starsContainer || !recipeCard) return;
    const rating = [...starsContainer.children].indexOf(starButton) + 1;
    const recipeId = recipeCard.dataset.id;
    if (!recipeId) {
        console.error("Recipe ID is missing!");
        return;
    }
    // Save the rating to local storage.
    saveRating(recipeId, rating);
    displayRating(starsContainer, recipeId);
});

document.addEventListener("DOMContentLoaded", updateAllRatings);
//display rating becomes global scope by assigning it to the window object (I couldn't find offical documentation but https://stackoverflow.com/a/59027086 )
window.getFavorites = getFavorites;
window.saveFavorite = saveFavorite;
window.removeFavorite = removeFavorite;
window.isFavorite = isFavorite;
window.saveRating = saveRating;
window.getRating = getRating;
window.displayRating = displayRating;
window.updateAllRatings = updateAllRatings;
window.updateFavoriteButton = updateFavoriteButton;


//PAGE SETUP

// Get elements from favorites.html
const favoriteGrid = document.getElementById("favoriteRecipeGrid");
const favoriteSearch = document.getElementById("favoriteSearch");
const favoriteCuisineFilter = document.getElementById("favoriteCuisineFilter");
const favoriteSort = document.getElementById("favoriteSort");
const activeFavoriteFilter = document.getElementById("activeFavoriteFilter");
const emptyFavorites = document.getElementById("emptyFavorites");
const noFavoriteResults = document.getElementById("noFavoriteResults");
const clearFavoriteFilters = document.getElementById("clearFavoriteFilters");
const resetFavoriteSearch = document.getElementById("resetFavoriteSearch");

//Store the saved recipes
let favoriteRecipes = [];

//opening of the page
function initializeFavoritesPage() 
{
    // Prevent errors when this file is loaded on Explore.
    if (!favoriteGrid) return;
    // Get recipes already saved in local storage.
    favoriteRecipes = getFavorites();
    // Populate the cuisine dropdown.
    populateFavoriteCuisineOptions();
    // Display the saved recipes.
    filterFavorites();
}

//dropdown
function populateFavoriteCuisineOptions() 
{
    if (!favoriteCuisineFilter) return;
    const cuisines = [...new Set(favoriteRecipes.map(recipe => recipe.cuisine).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    favoriteCuisineFilter.innerHTML =
        '<option value="">All cuisines</option>';
    cuisines.forEach(cuisine => 
    {
        const option = document.createElement("option");
        option.value = cuisine;
        option.textContent = cuisine;
        favoriteCuisineFilter.appendChild(option);
    });
}

//filtering
function filterFavorites() 
{
    if (!favoriteGrid) return;
    const searchTerm = favoriteSearch.value.trim().toLowerCase();
    const cuisine = favoriteCuisineFilter.value;
    const sortType = favoriteSort.value;
    let filteredRecipes = favoriteRecipes.filter(recipe => 
    {
        const searchableText = [recipe.name, recipe.country, recipe.region, recipe.cuisine, recipe.description, ...(recipe.ingredients || []), ...(recipe.dietaryTags || [])].join(" ").toLowerCase();
        const matchesSearch =
            !searchTerm || searchableText.includes(searchTerm);
        const matchesCuisine =
            !cuisine || recipe.cuisine === cuisine;
        return matchesSearch && matchesCuisine;
    });
    //alphabetically
    if (sortType === "name") 
    {
        filteredRecipes.sort((a, b) =>
            a.name.localeCompare(b.name)
        );
    }
    //highest rating
    else if (sortType === "rating") {
        filteredRecipes.sort((a, b) =>
            getRating(b.id) - getRating(a.id)
        );
    }
    //recently added
    else 
    {
        filteredRecipes.reverse();
    }
    displayFavoriteRecipes(filteredRecipes);
    window.updateAllRatings();
    updateActiveFavoriteFilter();
}

function displayFavoriteRecipes(recipes) 
{
    const hasFavorites = favoriteRecipes.length > 0;
    const hasResults = recipes.length > 0;
    emptyFavorites.classList.toggle("hidden", hasFavorites);
    noFavoriteResults.classList.toggle(
        "hidden",
        !hasFavorites || hasResults
    );
    favoriteGrid.classList.toggle("hidden", !hasResults);
    //reusing the card generator from explore.js.
    window.displayRecipes(recipes, favoriteGrid);

}


function updateActiveFavoriteFilter() 
{
    const active = [];
    if (favoriteSearch.value.trim()) 
        {
        active.push(`"${favoriteSearch.value.trim()}"`);
    }
    if (favoriteCuisineFilter.value) 
    {
        active.push(favoriteCuisineFilter.value);
    }
    activeFavoriteFilter.textContent = active.length
        ? `Filters: ${active.join(" · ")}`
        : "Showing all saved dishes";
}

//event listeners
favoriteSearch?.addEventListener("input", filterFavorites);
favoriteCuisineFilter?.addEventListener("change", filterFavorites);
favoriteSort?.addEventListener("change",filterFavorites);

function clearFilters() 
{
    if (!favoriteGrid) return;
    favoriteSearch.value = "";
    favoriteCuisineFilter.value = "";
    favoriteSort.value = "recent";
    filterFavorites();
}
clearFavoriteFilters?.addEventListener("click", clearFilters);
document.addEventListener("DOMContentLoaded", () => {initializeFavoritesPage();});
