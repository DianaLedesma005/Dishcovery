const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MEALS = ["breakfast", "lunch", "dinner"];

let recipes = [];
let selectedSlot = { day: null, meal: null };

document.addEventListener("DOMContentLoaded", async function () {
  recipes = await loadPlannerRecipes();
  loadOrInitPlan();
  renderWeek();
  bindEvents();
  checkUrlRecipe();
});

async function loadPlannerRecipes() {
  try {
    const response = await fetch("data/recipes.json");
    if (!response.ok) {
      throw new Error("Could not load recipes.json");
    }
    return await response.json();
  } catch (error) {
    return [
      {
        id: 1,
        name: "Chicken Tikka Masala",
        country: "India",
        region: "South Asia",
        cuisine: "Indian",
        image: "images/dishes/tikka.jpg",
        ingredients: ["chicken", "tomatoes", "cream"],
        flavors: ["spicy", "savory"],
        dietaryTags: ["gluten-free"],
        mealTypes: ["dinner"],
        prepTime: 20,
        cookTime: 40,
        instructions: [
          "Prepare the ingredients.",
          "Cook the chicken.",
          "Prepare the sauce.",
          "Combine and serve."
        ]
      }
    ];
  }
}

function emptyPlan() {
  const plan = {};
  DAYS.forEach(function (day) {
    plan[day] = { breakfast: null, lunch: null, dinner: null };
  });
  return plan;
}

function loadOrInitPlan() {
  const saved = DishcoveryStorage.getMealPlan();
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

  DishcoveryStorage.saveMealPlan(plan);
  return plan;
}

function findRecipeById(id) {
  const numericId = Number(id);
  if (isNaN(numericId)) return null;
  return recipes.find(function (recipe) {
    return Number(recipe.id) === numericId;
  }) || null;
}

function renderWeek() {
  const weekGrid = document.querySelector("#week-grid");
  const plan = DishcoveryStorage.getMealPlan();

  weekGrid.innerHTML = DAYS.map(function (day) {
    const mealsHtml = MEALS.map(function (meal) {
      const recipe = plan[day][meal] ? findRecipeById(plan[day][meal]) : null;

      if (recipe) {
        return `
          <div class="meal-slot">
            <div class="meal-label">${meal}</div>
            <div class="meal-name">${recipe.name} (${recipe.cuisine})</div>
            <div class="meal-actions">
              <button type="button" class="btn btn-outline btn-sm" onclick="openModal('${day}', '${meal}')">Replace</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="removeMeal('${day}', '${meal}')">Remove</button>
            </div>
          </div>
        `;
      }

      return `
        <div class="meal-slot">
          <div class="meal-label">${meal}</div>
          <button type="button" class="btn btn-primary btn-sm" onclick="openModal('${day}', '${meal}')">+ Add ${meal}</button>
        </div>
      `;
    }).join("");

    return `
      <div class="card day-card">
        <h2 class="day-title">${day}</h2>
        <div class="day-meals">${mealsHtml}</div>
      </div>
    `;
  }).join("");
}

function bindEvents() {
  document.querySelector("#generate-btn").addEventListener("click", generateFromFavorites);

  document.querySelector("#clear-btn").addEventListener("click", function () {
    DishcoveryStorage.saveMealPlan(emptyPlan());
    renderWeek();
    setStatus("Cleared your weekly meal plan.");
  });

  document.querySelector("#close-modal").addEventListener("click", closeModal);

  document.querySelector("#dish-modal").addEventListener("click", function (event) {
    if (event.target === this) {
      closeModal();
    }
  });

  document.querySelector("#search-input").addEventListener("input", renderChoices);
  document.querySelector("#only-favorites").addEventListener("change", renderChoices);
}

function openModal(day, meal) {
  selectedSlot = { day: day, meal: meal };
  document.querySelector("#modal-title").textContent = `${day} — ${meal}`;
  document.querySelector("#search-input").value = "";
  document.querySelector("#only-favorites").checked = DishcoveryStorage.getFavorites().length > 0;
  renderChoices();
  document.querySelector("#dish-modal").classList.add("open");
}

function closeModal() {
  document.querySelector("#dish-modal").classList.remove("open");
}

function renderChoices() {
  const choicesBox = document.querySelector("#dish-choices");
  const searchText = document.querySelector("#search-input").value.trim().toLowerCase();
  const favOnly = document.querySelector("#only-favorites").checked;
  const favIds = DishcoveryStorage.getFavorites().map(Number);

  const filtered = recipes.filter(function (recipe) {
    if (favOnly && !favIds.includes(Number(recipe.id))) {
      return false;
    }
    if (searchText && !recipe.name.toLowerCase().includes(searchText)) {
      return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    choicesBox.innerHTML = "<p>No matching dishes found.</p>";
    return;
  }

  choicesBox.innerHTML = filtered
    .map(function (recipe) {
      return `
        <div class="dish-choice">
          <div>
            <strong>${recipe.name}</strong><br />
            <small>${recipe.cuisine} &bull; ${(recipe.mealTypes || []).join(", ")}</small>
          </div>
          <button type="button" class="btn btn-primary btn-sm" onclick="saveMeal(${recipe.id})">Select</button>
        </div>
      `;
    })
    .join("");
}

function saveMeal(recipeId) {
  const numericId = Number(recipeId);
  if (isNaN(numericId)) return;

  const plan = loadOrInitPlan();
  plan[selectedSlot.day][selectedSlot.meal] = numericId;
  DishcoveryStorage.saveMealPlan(plan);
  closeModal();
  renderWeek();

  const recipe = findRecipeById(numericId);
  setStatus(`Saved "${recipe ? recipe.name : "Dish"}" for ${selectedSlot.day} ${selectedSlot.meal}.`);
}

function removeMeal(day, meal) {
  const plan = loadOrInitPlan();
  plan[day][meal] = null;
  DishcoveryStorage.saveMealPlan(plan);
  renderWeek();
  setStatus(`Removed ${meal} from ${day}.`);
}

function generateFromFavorites() {
  const favIds = DishcoveryStorage.getFavorites().map(Number);
  const favRecipes = recipes.filter(function (recipe) {
    return favIds.includes(Number(recipe.id));
  });

  const pool = favRecipes.length > 0 ? favRecipes : recipes;
  if (pool.length === 0) {
    setStatus("No recipes available to generate a plan.");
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

  DishcoveryStorage.saveMealPlan(plan);
  renderWeek();
  setStatus(
    favRecipes.length > 0
      ? "Generated a weekly meal plan from your favorites!"
      : "Generated a weekly meal plan from available recipes."
  );
}

function checkUrlRecipe() {
  const params = new URLSearchParams(window.location.search);
  const rawId = params.get("recipeId");
  if (!rawId) return;

  const recipe = findRecipeById(rawId);
  if (recipe) {
    const plan = loadOrInitPlan();
    plan.Monday.dinner = recipe.id;
    DishcoveryStorage.saveMealPlan(plan);
    renderWeek();
    setStatus(`Added "${recipe.name}" to Monday dinner.`);
  }
}

function setStatus(message) {
  document.querySelector("#status-message").textContent = message;
}