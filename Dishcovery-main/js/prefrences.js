
"use strict";

// =========================================================
// DISHCOVERY — PREFERENCES PAGE
// =========================================================

const randomRecipeResults =
    document.getElementById("random-recipe-results");

const shuffleButton =
    document.getElementById("shuffle-recipes");

const dietCheckboxes =
    document.querySelectorAll('input[name="diet"]');

// Convert the preference checkbox value to the recipe JSON tag.
function getDietTag(value) {
    const normalized = value.toLowerCase();

    if (normalized === "gluten-free") {
        return "gluten-free";
    }

    return normalized;
}

// Get the selected dietary preferences.
function getSelectedDiets() {
    return [...dietCheckboxes]
        .filter(checkbox =>
            checkbox.checked && checkbox.value !== "No Restrictions"
        )
        .map(checkbox => getDietTag(checkbox.value));
}

// Return recipes that match the selected dietary preferences.
function getRecipesForPreferences() {
    const recipes = window.allRecipes || [];

    const noRestrictionsSelected = [...dietCheckboxes].some(
        checkbox =>
            checkbox.checked &&
            checkbox.value === "No Restrictions"
    );

    const selectedDiets = getSelectedDiets();

    // No selection or No Restrictions means all recipes are allowed.
    if (noRestrictionsSelected || selectedDiets.length === 0) {
        return recipes;
    }

    // A recipe can match any one of the selected dietary preferences.
    return recipes.filter(recipe => {
        const recipeTags = (recipe.dietaryTags || []).map(tag =>
            tag.toLowerCase()
        );

        return selectedDiets.some(diet =>
            recipeTags.includes(diet)
        );
    });
}

// Shuffle an array without changing the original recipe list.
function shuffleArray(items) {
    const shuffled = [...items];

    for (let i = shuffled.length - 1; i > 0; i--) {
        const randomIndex = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[randomIndex]] =
            [shuffled[randomIndex], shuffled[i]];
    }

    return shuffled;
}

// Display three random recipes that match the selected preferences.
function shuffleRecipes() {
    if (!randomRecipeResults) return;

    const recipes = window.allRecipes || [];

    if (!recipes.length) {
        randomRecipeResults.innerHTML =
            "<p>Recipes are still loading. Please try again.</p>";
        return;
    }

    const matchingRecipes = getRecipesForPreferences();

    if (matchingRecipes.length === 0) {
        randomRecipeResults.innerHTML = `
            <p>No recipes match your selected dietary preferences.
            Try changing your selections.</p>
        `;
        return;
    }

    const shuffled = shuffleArray(matchingRecipes);

    // Show up to three recipes.
    const selectedRecipes = shuffled.slice(0, 3);

    if (typeof window.displayRecipes === "function") {
        window.displayRecipes(selectedRecipes, randomRecipeResults);
    }
}

// Make No Restrictions mutually exclusive with the other diet choices.
dietCheckboxes.forEach(checkbox => {
    checkbox.addEventListener("change", () => {
        if (checkbox.value === "No Restrictions" && checkbox.checked) {
            dietCheckboxes.forEach(otherCheckbox => {
                if (otherCheckbox !== checkbox) {
                    otherCheckbox.checked = false;
                }
            });
        } else if (
            checkbox.value !== "No Restrictions" &&
            checkbox.checked
        ) {
            const noRestrictions = [...dietCheckboxes].find(
                item => item.value === "No Restrictions"
            );

            if (noRestrictions) {
                noRestrictions.checked = false;
            }
        }
    });
});

// Shuffle button.
shuffleButton?.addEventListener("click", shuffleRecipes);

// Wait for recipes to finish loading before showing the first results.
window.addEventListener("dishcovery:recipes-loaded", shuffleRecipes);

// Also handle the case where recipes loaded before this script ran.
if (window.allRecipes?.length) {
    shuffleRecipes();
}
