import "../styles/landing-previews.css";

const features = [
  {
    number: "01",
    title: "Organize Your Library",
    description:
      "Browse your collection at a glance with covers, statuses, ratings, genres, and tags clearly organized.",
    imagePath: "/assets/landing-previews/library-preview.png",
    imageAlt:
      "My Little Library collection page showing books, ratings, statuses, genres, and tags"
  },
  {
    number: "02",
    title: "Add and Manage Book Details",
    description:
      "Add new titles and keep notes, dates, reviews, and other important details together in one place.",
    imagePath: "/assets/landing-previews/add-book-preview.png",
    imageAlt:
      "My Little Library book form for adding and managing book details"
  },
  {
    number: "03",
    title: "Understand Your Reading Habits",
    description:
      "Review your reading activity, average ratings, and collection breakdowns in one place.",
    imagePath: "/assets/landing-previews/statistics-preview.png",
    imageAlt:
      "My Little Library statistics page showing reading activity and collection breakdowns"
  },
  {
    number: "04",
    title: "Set and Follow a Reading Goal",
    description:
      "Choose a weekly, monthly, or yearly target and monitor your progress from anywhere in the app.",
    imagePath: "/assets/landing-previews/reading-goal-preview.png",
    imageAlt:
      "My Little Library reading goal page showing a reading target and progress"
  }
];

function renderFeaturePreview(feature, index) {
  const reversedClass =
    index % 2 === 1 ? "website-preview-card-reversed" : "";

  return `
    <article class="website-preview-card ${reversedClass}">
      <div class="website-preview-copy">
        <span class="website-preview-number">
          ${feature.number}
        </span>

        <h3>${feature.title}</h3>

        <p>${feature.description}</p>
      </div>

      <div class="website-preview-image-frame">
        <img
          class="website-preview-image"
          src="${feature.imagePath}"
          alt="${feature.imageAlt}"
          loading="lazy"
        />
      </div>
    </article>
  `;
}

export function renderLandingPreviews(isAuthenticated = false) {
  return `
    <section id="features-section" class="website-preview-section">
      <div class="website-preview-heading">
        <span class="website-preview-eyebrow">
          Explore the experience
        </span>

        <h2>See your reading life in one place</h2>

        <p>
          Organize your collection, record meaningful details,
          explore your habits, and stay motivated with personal goals.
        </p>
      </div>

      <div class="website-preview-list">
        ${features.map(renderFeaturePreview).join("")}
      </div>

      ${
        !isAuthenticated
          ? `
            <div class="website-preview-action">
              <div>
                <h3>Ready to build your own library?</h3>

                <p>
                  Create an account and start organizing your reading today.
                </p>
              </div>

              <button
                id="preview-signup-button"
                class="darker-button"
                type="button"
              >
                Get Started
              </button>
            </div>
          `
          : ""
      }
    </section>
  `;
}