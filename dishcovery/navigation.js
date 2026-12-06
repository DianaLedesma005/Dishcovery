document.addEventListener("DOMContentLoaded", function () {
  const header = document.querySelector("#site-header");
  const footer = document.querySelector("#site-footer");
  const currentPage = window.location.pathname.split("/").pop() || "index.html";

  let favCount = 0;
  if (typeof DishcoveryStorage !== "undefined") {
    favCount = DishcoveryStorage.getFavorites().length;
  }

  const navPages = [
    { label: "Home", href: "index.html" },
    { label: "Explore", href: "explore.html" },
    { label: "Preferences", href: "preferences.html" },
    { label: "Favorites", href: "favorites.html" },
    { label: "Meal Planner", href: "planner.html" }
  ];

  if (header) {
    let linksHtml = "";
    navPages.forEach(function (page) {
      const activeClass = currentPage === page.href ? "active" : "";
      const badgeHtml =
        page.href === "favorites.html" && favCount > 0
          ? `<span class="nav-badge">${favCount}</span>`
          : "";
      linksHtml += `<li><a href="${page.href}" class="${activeClass}">${page.label}${badgeHtml}</a></li>`;
    });

    header.innerHTML = `
      <nav class="navbar">
        <div class="container nav-inner">
          <a href="index.html" class="nav-brand">Dishcovery</a>
          <ul class="nav-links">${linksHtml}</ul>
        </div>
      </nav>
    `;
  }

  if (footer) {
    const todayText = new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    });

    footer.innerHTML = `
      <div class="footer">
        <div class="container">
          <p>Dishcovery &mdash; Global Recipe Discovery &amp; Weekly Meal Planner &bull; ${todayText}</p>
        </div>
      </div>
    `;
  }
});