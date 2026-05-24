export function renderLandingPage(container) {
    container.innerHTML = `
        <main class="landing-page">
            <section class="hero">
                <h1>MyLittleLibrary</h1>
                <p>
                    Track the stories you have read, organize your personal library,
                    and watch your bookshelf grow as your collection grows.
                </p>

                <div class="hero-actions">
                    <button id="signup-button">Sign Up</button>
                    <button id="login-button">Log In</button>
                </div>
            </section>
        </main>
    `;

    const signupButton = document.getElementById("signup-button");
    const loginButton = document.getElementById("login-button");

    signupButton.addEventListener("click", () => {
        console.log("Go to signup page");
    });

    loginButton.addEventListener("click", () => {
        console.log("Go to login page");
    });
}