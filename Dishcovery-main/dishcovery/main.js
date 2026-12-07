const SAMPLE_RECIPES = [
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

async function getRecipes() {
  try {
    const response = await fetch("data/recipes.json");
    if (!response.ok) {
      throw new Error("Could not load recipes.json");
    }
    const data = await response.json();
    return data.length > 0 ? data : SAMPLE_RECIPES;
  } catch (error) {
    return SAMPLE_RECIPES;
  }
}

document.addEventListener("DOMContentLoaded", async function () {
  const featuredList = document.querySelector("#featured-list");
  if (!featuredList) return;

  const recipes = await getRecipes();
  const favorites = DishcoveryStorage.getFavorites();
  const mealPlan = DishcoveryStorage.getMealPlan();

  let plannedCount = 0;
  for (const day in mealPlan) {
    const dayMeals = mealPlan[day];
    if (dayMeals) {
      if (dayMeals.breakfast) plannedCount++;
      if (dayMeals.lunch) plannedCount++;
      if (dayMeals.dinner) plannedCount++;
    }
  }

  document.querySelector("#stat-recipes").textContent = recipes.length;
  document.querySelector("#stat-favorites").textContent = favorites.length;
  document.querySelector("#stat-planned").textContent = plannedCount;

  const featured = recipes.slice(0, 3);
  featuredList.innerHTML = featured
    .map(function (recipe) {
      const totalTime = (Number(recipe.prepTime) || 0) + (Number(recipe.cookTime) || 0);
      const tagsHtml = (recipe.mealTypes || [])
        .map(function (meal) {
          return `<span class="tag">${meal}</span>`;
        })
        .join("");

      return `
        <div class="card">
          <h3>${recipe.name}</h3>
          <p>${recipe.cuisine} &bull; ${recipe.country} &bull; ${totalTime} min</p>
          <div>${tagsHtml}</div>
          <div style="margin-top: 14px;">
            <a href="planner.html?recipeId=${recipe.id}" class="btn btn-primary btn-sm">Add to Plan</a>
          </div>
        </div>
      `;
    })
    .join("");
});