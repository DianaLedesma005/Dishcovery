const randomRecipeResults = document.getElementById("random-recipe-results");
const shuffleButton = document.getElementById("shuffle-recipes");

function shuffleRecipes() 
{
    if (!randomRecipeResults) return;
    const recipes = window.allRecipes || [];
    if (!recipes.length) 
    {
        randomRecipeResults.innerHTML = "<p>Recipes are still loading. Please try again.</p>";
        return;
    }

    const shuffled = [...recipes].sort(() => Math.random() - 0.5);

    window.displayRecipes(shuffled.slice(0, 3),randomRecipeResults);
}

shuffleButton?.addEventListener("click", shuffleRecipes);
document.addEventListener("DOMContentLoaded", () => 
{
    const checkRecipes = () => 
    {
        if (window.allRecipes?.length && window.displayRecipes) 
        {
            shuffleRecipes();
            return true;
        }
        return false;
    };

    if (checkRecipes()) return;

    const interval = setInterval(() => 
    {
        if (checkRecipes()) 
        {
            clearInterval(interval);
        }
    }, 100);
});