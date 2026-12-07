
"use strict";

// =========================================================
// DISHCOVERY — WEEKLY MEAL PLANNER
// Uses localStorage directly. No storage.js required.
// =========================================================

const DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
];

const MEALS = ["breakfast", "lunch", "dinner"];

let recipes = [];
let selectedSlot = {
    day: null,
    meal: null
};

// localStorage keys.
const FAVORITES_KEY = "favorites";
const MEAL_PLAN_KEY = "mealPlan";

// =========================================================
// INITIALIZATION
// =========================================================

document.addEventListener("DOMContentLoaded", async function () {

    recipes = await loadPlannerRecipes();

    loadOrInitPlan();
    renderWeek();
    bindEvents();
    checkUrlRecipe();

});

// =========================================================
// LOCAL STORAGE FUNCTIONS
// =========================================================

// Get favorite recipe objects from localStorage.
function getPlannerFavorites() {
    try {
        return JSON.parse(localStorage.getItem(FAVORITES_KEY)) || [];
    } catch (error) {
        console.error("Could not read favorites:", error);
        return [];
    }
}

// Get the saved weekly meal plan.
function getSavedMealPlan() {
    try {
        return JSON.parse(localStorage.getItem(MEAL_PLAN_KEY)) || {};
    } catch (error) {
        console.error("Could not read the meal plan:", error);
        return {};
    }
}

// Save a weekly meal plan.
function saveMealPlan(plan) {
    localStorage.setItem(MEAL_PLAN_KEY, JSON.stringify(plan));
}

// =========================================================
// LOAD RECIPES
// =========================================================

async function loadPlannerRecipes() {

    try {

        const response = await fetch("data/recipes.json");

        if (!response.ok) {
            throw new Error("Could not load recipes.json");
        }

        return await response.json();

    } catch (error) {

        console.error("Recipe loading error:", error);

        setStatus(
            "Could not load recipes. Check that data/recipes.json exists and use Live Server."
        );

        return [];
    }
}

// =========================================================
// MEAL PLAN SETUP
// =========================================================

// Create an empty weekly plan.
function emptyPlan() {

    const plan = {};

    DAYS.forEach(function (day) {

        plan[day] = {
            breakfast: null,
            lunch: null,
            dinner: null
        };

    });

    return plan;
}

// Load the saved plan or create an empty one.
function loadOrInitPlan() {

    const saved = getSavedMealPlan();
    const plan = emptyPlan();

    DAYS.forEach(function (day) {

        if (saved && saved[day]) {

            MEALS.forEach(function (meal) {

                if (saved[day][meal] !== undefined) {
                    plan[day][meal] = saved[day][meal];
                }

            });

        }

    });

    saveMealPlan(plan);

    return plan;
}

// Find a recipe using its ID.
function findRecipeById(id) {

    return recipes.find(function (recipe) {

        return String(recipe.id) === String(id);

    }) || null;
}

// =========================================================
// DISPLAY THE WEEK
// =========================================================

function renderWeek() {

    const weekGrid = document.querySelector("#week-grid");

    if (!weekGrid) return;

    const plan = loadOrInitPlan();

    weekGrid.innerHTML = DAYS.map(function (day) {

        const mealsHtml = MEALS.map(function (meal) {

            const recipe = plan[day][meal]
                ? findRecipeById(plan[day][meal])
                : null;

            if (recipe) {

                return `
                    <div class="meal-slot">

                        <div class="meal-label">
                            ${meal}
                        </div>

                        <div class="meal-name">
                            ${escapePlannerText(recipe.name)}
                            (${escapePlannerText(recipe.cuisine || "")})
                        </div>

                        <div class="meal-actions">

                            <button
                                type="button"
                                class="btn btn-outline btn-sm"
                                onclick="openModal('${day}', '${meal}')">
                                Replace
                            </button>

                            <button
                                type="button"
                                class="btn btn-outline btn-sm"
                                onclick="removeMeal('${day}', '${meal}')">
                                Remove
                            </button>

                        </div>

                    </div>
                `;

            }

            return `
                <div class="meal-slot">

                    <div class="meal-label">
                        ${meal}
                    </div>

                    <button
                        type="button"
                        class="btn btn-primary btn-sm"
                        onclick="openModal('${day}', '${meal}')">
                        + Add ${meal}
                    </button>

                </div>
            `;

        }).join("");

        return `
            <div class="card day-card">

                <h2 class="day-title">
                    ${day}
                </h2>

                <div class="day-meals">
                    ${mealsHtml}
                </div>

            </div>
        `;

    }).join("");

}

// Escape recipe text before inserting it into HTML.
function escapePlannerText(value) {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}

// =========================================================
// EVENT LISTENERS
// =========================================================

function bindEvents() {

    document.querySelector("#generate-btn")
        ?.addEventListener("click", generateFromFavorites);

    document.querySelector("#clear-btn")
        ?.addEventListener("click", function () {

            saveMealPlan(emptyPlan());

            renderWeek();

            setStatus("Cleared your weekly meal plan.");

        });

    document.querySelector("#close-modal")
        ?.addEventListener("click", closeModal);

    document.querySelector("#dish-modal")
        ?.addEventListener("click", function (event) {

            if (event.target === this) {
                closeModal();
            }

        });

    document.querySelector("#search-input")
        ?.addEventListener("input", renderChoices);

    document.querySelector("#only-favorites")
        ?.addEventListener("change", renderChoices);

    // Allow the Escape key to close the dish picker.
    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {
            closeModal();
        }

    });

}

// =========================================================
// OPEN AND CLOSE THE DISH PICKER
// =========================================================

function openModal(day, meal) {

    selectedSlot = {
        day: day,
        meal: meal
    };

    document.querySelector("#modal-title").textContent =
        `${day} — ${meal}`;

    document.querySelector("#search-input").value = "";

    const favorites = getPlannerFavorites();

    document.querySelector("#only-favorites").checked =
        favorites.length > 0;

    renderChoices();

    const modal = document.querySelector("#dish-modal");

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");

}

function closeModal() {

    const modal = document.querySelector("#dish-modal");

    if (!modal) return;

    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");

}

// =========================================================
// DISPLAY AVAILABLE DISHES
// =========================================================

function renderChoices() {

    const choicesBox = document.querySelector("#dish-choices");

    if (!choicesBox) return;

    const searchText =
        document.querySelector("#search-input").value.trim().toLowerCase();

    const favoritesOnly =
        document.querySelector("#only-favorites").checked;

    // Favorites are stored as recipe objects, so get their IDs.
    const favoriteIds = getPlannerFavorites().map(function (recipe) {
        return String(recipe.id);
    });

    const filtered = recipes.filter(function (recipe) {

        if (
            favoritesOnly &&
            !favoriteIds.includes(String(recipe.id))
        ) {
            return false;
        }

        if (
            searchText &&
            !recipe.name.toLowerCase().includes(searchText)
        ) {
            return false;
        }

        return true;

    });

    if (filtered.length === 0) {

        choicesBox.innerHTML =
            "<p>No matching dishes found.</p>";

        return;
    }

    choicesBox.innerHTML = filtered.map(function (recipe) {

        return `
            <div class="dish-choice">

                <div>

                    <strong>
                        ${escapePlannerText(recipe.name)}
                    </strong>

                    <br>

                    <small>
                        ${escapePlannerText(recipe.cuisine || "")}
                        &bull;
                        ${escapePlannerText(
                            (recipe.mealTypes || []).join(", ")
                        )}
                    </small>

                </div>

                <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    onclick="saveMeal(${Number(recipe.id)})">
                    Select
                </button>

            </div>
        `;

    }).join("");

}

// =========================================================
// SAVE OR REMOVE A MEAL
// =========================================================

function saveMeal(recipeId) {

    if (!selectedSlot.day || !selectedSlot.meal) {
        setStatus("Choose a day and meal first.");
        return;
    }

    const recipe = findRecipeById(recipeId);

    if (!recipe) {
        setStatus("That recipe could not be found.");
        return;
    }

    const plan = loadOrInitPlan();

    plan[selectedSlot.day][selectedSlot.meal] = recipe.id;

    saveMealPlan(plan);

    const savedDay = selectedSlot.day;
    const savedMeal = selectedSlot.meal;

    closeModal();

    renderWeek();

    setStatus(
        `Saved "${recipe.name}" for ${savedDay} ${savedMeal}.`
    );

}

function removeMeal(day, meal) {

    const plan = loadOrInitPlan();

    plan[day][meal] = null;

    saveMealPlan(plan);

    renderWeek();

    setStatus(`Removed ${meal} from ${day}.`);

}

// =========================================================
// GENERATE A PLAN FROM FAVORITES
// =========================================================

function generateFromFavorites() {

    // Get favorite recipe IDs from saved recipe objects.
    const favoriteIds = getPlannerFavorites().map(function (recipe) {
        return String(recipe.id);
    });

    const favoriteRecipes = recipes.filter(function (recipe) {
        return favoriteIds.includes(String(recipe.id));
    });

    // If there are no favorites, use all available recipes.
    const pool = favoriteRecipes.length > 0
        ? favoriteRecipes
        : recipes;

    if (pool.length === 0) {

        setStatus("No recipes are available to generate a plan.");

        return;
    }

    const plan = emptyPlan();

    let index = 0;

    DAYS.forEach(function (day) {

        MEALS.forEach(function (meal) {

            plan[day][meal] = pool[index % pool.length].id;

            index++;

        });

    });

    saveMealPlan(plan);

    renderWeek();

    setStatus(
        favoriteRecipes.length > 0
            ? "Generated a weekly meal plan from your favorites!"
            : "Generated a weekly meal plan from available recipes."
    );

}

// =========================================================
// HANDLE RECIPE LINKS FROM OTHER PAGES
// =========================================================

function checkUrlRecipe() {

    const params = new URLSearchParams(window.location.search);

    const rawId = params.get("recipeId");

    if (!rawId) return;

    const recipe = findRecipeById(rawId);

    if (!recipe) return;

    const plan = loadOrInitPlan();

    plan.Monday.dinner = recipe.id;

    saveMealPlan(plan);

    renderWeek();

    setStatus(`Added "${recipe.name}" to Monday dinner.`);

}

// =========================================================
// STATUS MESSAGE
// =========================================================

function setStatus(message) {

    const statusMessage =
        document.querySelector("#status-message");

    if (statusMessage) {
        statusMessage.textContent = message;
    }

}
