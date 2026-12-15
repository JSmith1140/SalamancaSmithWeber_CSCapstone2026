/* Resource Library JS */
let currentPage = 1;
const limit = 8; // how many resources can spawn before having to load more
let isLoading = false;

// Currently applied filters
let selectedDomainIds = [];
let selectedMediaTypes = [];

/**
 * Function to getResources
 * @param {*} resetGrid
 * @returns
 */
async function getResources(resetGrid = false) {
  if (isLoading) return;

  const grid = document.getElementById("resourceGrid");
  if (!grid) return;

  isLoading = true;

  if (resetGrid) {
    currentPage = 1;
    grid.replaceChildren();
  }

  const search = document.getElementById("searchInput")?.value.trim() || "";

  const query = new URLSearchParams({
    page: currentPage,
    limit: limit,
    search: search,
  });

  // Send multiple selected domains and media types
  if (selectedDomainIds.length > 0) {
    query.set("domainIds", selectedDomainIds.join(","));
  }

  if (selectedMediaTypes.length > 0) {
    query.set("mediaTypes", selectedMediaTypes.join(","));
  }

  try {
    const response = await fetch(`/resources?${query.toString()}`); // fetch resource from the server

    if (!response.ok) {
      throw new Error(`Server returned status: ${response.status}`);
    }

    const data = await response.json();

    // call UI functions
    renderGrids(data.resources || []);
    toggleLoadMoreButton(data.hasMore || false);

    currentPage++;
  } catch (error) {
    console.error("Failed to load resources:", error);

    if (currentPage === 1) {
      grid.replaceChildren();

      const message = document.createElement("p");
      message.className = "error-msg";
      message.textContent = "Failed to load resources.";

      grid.appendChild(message);
    }
  } finally {
    isLoading = false;
  }
}

/**
 * Render resource grids
 * @param {*} resources
 * @returns
 */
function renderGrids(resources) {
  const grid = document.getElementById("resourceGrid");

  // no resources to load
  if (resources.length === 0 && currentPage === 1) {
    const message = document.createElement("p");
    message.className = "no-results";
    message.textContent = "No resources found.";
    grid.appendChild(message);
    return;
  }

  // load the resources onto the page
  resources.forEach((item) => {
    const card = document.createElement("div");
    card.className = "resource-card";

    if (
      item.mediaType === "worksheet" ||
      item.mediaType === "guide" ||
      item.mediaType === "other" ||
      item.mediaType === "video" ||
      item.mediaType === "podcast"
    ) {
      const preview = document.createElement("div");
      preview.className = "pdf-preview";

      const badge = document.createElement("span");
      badge.className = "type-badge";

      // change badge contents based on media type
      if (item.mediaType === "worksheet") {
        badge.textContent = "Worksheet";
        preview.style.backgroundColor = "#dcfce7"; // green-100
        badge.style.color = "#15803d";
      } else if (item.mediaType === "guide") {
        badge.textContent = "Study Guide";
        preview.style.backgroundColor = "#ffedd5"; // orange-100
        badge.style.color = "#c2410c";
      } else if (item.mediaType === "video") {
        badge.textContent = "Video";
        preview.style.backgroundColor = "#e0f2fe"; // sky-100
        badge.style.color = "#0369a1";
      } else if (item.mediaType === "podcast") {
        badge.textContent = "Podcast";
        preview.style.backgroundColor = "#f3e8ff"; // purple-100
        badge.style.color = "#7e22ce";
      } else if (item.mediaType === "other") {
        badge.textContent = "Other";
        preview.style.backgroundColor = "#ffe4e6"; // rose-100
        badge.style.color = "#be123c";
      }

      preview.appendChild(badge);

      card.appendChild(preview);
    }

    const body = document.createElement("div");
    body.className = "card-body flex flex-col flex-1";

    const domain = document.createElement("span");
    domain.className = "domain-label";
    domain.textContent = item.domainName || "All Domains";

    const title = document.createElement("h3");
    title.className =
      "text-xl font-bold text-gray-900 mb-2 leading-snug min-h-[58px]";
    title.textContent = item.title || "";

    const description = document.createElement("p");
    description.className = "text-sm text-gray-600 mb-6 min-h-[48px]";
    description.textContent = item.resourceDescription || "";

    const link = document.createElement("a");
    link.href = item.contentUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    // change button text based on media type
    if (item.mediaType === "video") {
      link.textContent = "View Video";
    } else if (item.mediaType === "podcast") {
      link.textContent = "View Podcast";
    } else if (item.mediaType === "guide" || item.mediaType === "worksheet") {
      link.textContent = "View PDF";
    } else {
      link.textContent = "View Other";
    }

    body.append(domain, title, description, link);
    card.appendChild(body);
    grid.appendChild(card);
  });
}

/**
 * Show or hide load more button based on how many resources are left to load
 * @param {*} hasMore
 */
function toggleLoadMoreButton(hasMore) {
  const button = document.getElementById("loadMoreBtn");

  if (button) {
    button.style.display = hasMore ? "inline-block" : "none";
  }
}

const filterModal = document.getElementById("filterModal");
const filterBtn = document.getElementById("filterBtn");

/**
 * Function to open filter modal so users can filter down the resources
 * @returns
 */
function openFilterModal() {
  if (!filterModal) return;

  // Show the currently applied selections
  document.querySelectorAll('input[name="domainOption"]').forEach((input) => {
    input.checked = selectedDomainIds.includes(input.value);
  });

  document.querySelectorAll('input[name="mediaOption"]').forEach((input) => {
    input.checked = selectedMediaTypes.includes(input.value);
  });

  filterModal.hidden = false;
  document.body.classList.add("filter-open");

  document.getElementById("closeFilterBtn")?.focus();
}

/**
 * Function to close filter modal
 * @returns
 */
function closeFilterModal() {
  if (!filterModal) return;

  filterModal.hidden = true;
  document.body.classList.remove("filter-open");
  filterBtn?.focus();
}

// filter modal opens when user clicks filter button
filterBtn?.addEventListener("click", openFilterModal);

document
  .getElementById("closeFilterBtn")
  ?.addEventListener("click", closeFilterModal);

// Close when clicking outside the filter overlay
filterModal?.addEventListener("click", (event) => {
  if (event.target === filterModal) {
    closeFilterModal();
  }
});

// Clear all selections in the modal
document.getElementById("clearFiltersBtn")?.addEventListener("click", () => {
  document
    .querySelectorAll('input[name="domainOption"], input[name="mediaOption"]')
    .forEach((input) => {
      input.checked = false;
    });
});

// Apply selected filters
document
  .getElementById("applyFiltersBtn")
  ?.addEventListener("click", async () => {
    selectedDomainIds = Array.from(
      document.querySelectorAll('input[name="domainOption"]:checked'),
    ).map((input) => input.value);

    selectedMediaTypes = Array.from(
      document.querySelectorAll('input[name="mediaOption"]:checked'),
    ).map((input) => input.value);

    closeFilterModal();
    await getResources(true);
  });

// Search only when the Search button is clicked
document
  .getElementById("searchBtn")
  ?.addEventListener("click", () => getResources(true));

// Allow Enter to submit the search
document.getElementById("searchInput")?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    getResources(true);
  }
});

// Load more resources
document
  .getElementById("loadMoreBtn")
  ?.addEventListener("click", () => getResources(false));

// Initial load
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => getResources(true));
} else {
  getResources(true);
}
