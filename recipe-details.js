// =========================================================
// DISHCOVERY — RECIPE DETAILS AND COOKING TIMER
// Opens a recipe dialog and provides a configurable timer.
// =========================================================

"use strict";

window.RecipeDetails = (function () {
    const dialog = document.getElementById("recipeDialog");
    const dialogContent = document.getElementById("dialogContent");
    const closeButton = document.getElementById("closeDialog");

    let timerInterval = null;
    let remainingSeconds = 0;
    let timerRunning = false;

    function open(recipe) {
        stopTimer();
        remainingSeconds = 0;

        dialogContent.replaceChildren();

        const hero = document.createElement("div");
        hero.className = "dialog-hero";

        const image = document.createElement("img");
        image.src = recipe.image;
        image.alt = recipe.imageAlt || recipe.name;
        image.onerror = function () {
            this.style.display = "none";
            hero.style.background = "linear-gradient(135deg, #E8DCCB, #A3B18A)";
        };
        hero.appendChild(image);

        const kicker = document.createElement("p");
        kicker.className = "dialog-kicker";
        kicker.textContent = `${recipe.country} · ${recipe.region} · ${recipe.cuisine}`;

        const title = document.createElement("h2");
        title.id = "detailTitle";
        title.textContent = recipe.name;

        const description = document.createElement("p");
        description.className = "dialog-description";
        description.textContent = recipe.description || "";

        const stats = document.createElement("div");
        stats.className = "dialog-stats";
        [
            `Prep: ${recipe.prepTime} min`,
            `Cook: ${recipe.cookTime} min`,
            `Serves: ${recipe.servings || 2}`
        ].forEach(text => {
            const pill = document.createElement("span");
            pill.className = "stat-pill";
            pill.textContent = text;
            stats.appendChild(pill);
        });

        const columns = document.createElement("div");
        columns.className = "dialog-columns";

        const ingredientSection = document.createElement("section");
        const ingredientHeading = document.createElement("h3");
        ingredientHeading.textContent = "Ingredients";
        const ingredientList = document.createElement("ul");
        ingredientList.className = "ingredient-list";

        (recipe.ingredients || []).forEach(ingredient => {
            const item = document.createElement("li");
            item.textContent = ingredient;
            ingredientList.appendChild(item);
        });
        ingredientSection.append(ingredientHeading, ingredientList);

        const instructionSection = document.createElement("section");
        const instructionHeading = document.createElement("h3");
        instructionHeading.textContent = "How to make it";
        const instructionList = document.createElement("ol");
        instructionList.className = "instruction-list";

        (recipe.instructions || []).forEach(instruction => {
            const item = document.createElement("li");
            item.textContent = instruction;
            instructionList.appendChild(item);
        });
        instructionSection.append(instructionHeading, instructionList);

        columns.append(ingredientSection, instructionSection);

        const timerPanel = createTimerPanel();
        dialogContent.append(hero, kicker, title, description, stats, columns, timerPanel);

        if (!dialog.open) {
            dialog.showModal();
        }
    }

    function createTimerPanel() {
        const panel = document.createElement("section");
        panel.className = "timer-panel";

        const heading = document.createElement("h3");
        heading.textContent = "Cooking timer";

        const help = document.createElement("p");
        help.className = "timer-help";
        help.textContent = "Set a countdown for a cooking step. The timer runs while this recipe is open.";

        const display = document.createElement("div");
        display.className = "timer-display";
        display.id = "timerDisplay";
        display.setAttribute("aria-live", "polite");
        display.textContent = "00:00";

        const inputRow = document.createElement("div");
        inputRow.className = "timer-input-row";

        const label = document.createElement("label");
        label.htmlFor = "timerMinutes";
        label.textContent = "Minutes:";

        const input = document.createElement("input");
        input.type = "number";
        input.id = "timerMinutes";
        input.min = "1";
        input.max = "240";
        input.value = "10";
        input.inputMode = "numeric";

        inputRow.append(label, input);

        const controls = document.createElement("div");
        controls.className = "timer-controls";

        const startButton = makeTimerButton("Start", false);
        const pauseButton = makeTimerButton("Pause", true);
        const resetButton = makeTimerButton("Reset", true);

        startButton.addEventListener("click", () => {
            if (!timerRunning && remainingSeconds === 0) {
                const minutes = Number(input.value);
                if (!Number.isInteger(minutes) || minutes < 1 || minutes > 240) {
                    input.setCustomValidity("Enter a whole number from 1 to 240.");
                    input.reportValidity();
                    return;
                }
                input.setCustomValidity("");
                remainingSeconds = minutes * 60;
            }
            startTimer();
        });

        pauseButton.addEventListener("click", pauseTimer);
        resetButton.addEventListener("click", () => {
            stopTimer();
            remainingSeconds = 0;
            updateTimerDisplay();
        });

        controls.append(startButton, pauseButton, resetButton);
        panel.append(heading, help, display, controls, inputRow);
        return panel;
    }

    function makeTimerButton(text, secondary) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = text;
        if (secondary) button.className = "timer-secondary";
        return button;
    }

    function startTimer() {
        if (timerRunning || remainingSeconds <= 0) return;

        timerRunning = true;
        updateTimerDisplay();

        timerInterval = window.setInterval(() => {
            remainingSeconds -= 1;
            updateTimerDisplay();

            if (remainingSeconds <= 0) {
                stopTimer();
                remainingSeconds = 0;
                updateTimerDisplay();
                window.alert("Your cooking timer is finished!");
            }
        }, 1000);
    }

    function pauseTimer() {
        stopTimer();
        updateTimerDisplay();
    }

    function stopTimer() {
        if (timerInterval !== null) {
            window.clearInterval(timerInterval);
            timerInterval = null;
        }
        timerRunning = false;
    }

    function updateTimerDisplay() {
        const display = document.getElementById("timerDisplay");
        if (!display) return;

        const minutes = Math.floor(remainingSeconds / 60);
        const seconds = remainingSeconds % 60;
        display.textContent =
            `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    closeButton.addEventListener("click", () => {
        stopTimer();
        dialog.close();
    });

    dialog.addEventListener("click", event => {
        if (event.target === dialog) {
            stopTimer();
            dialog.close();
        }
    });

    dialog.addEventListener("close", stopTimer);

    return { open };
})();
