export function renderNotFoundPage(container) {
    container.innerHTML = `
        <main class="not-found-page">
            <section class="not-found-content">
                <h1>Page Not Found</h1>
                <p>The page you are looking for does not exist.</p>
                <button id="back-to-landing-button">Back to Landing Page</button>
            </section>
        </main>
    `;

    const backButton = document.getElementById('back-to-landing-button');

    backButton.addEventListener('click', () => {
        window.history.pushState({}, '', '/landing');
        window.dispatchEvent(new Event('route-change'));
    });
}