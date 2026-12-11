import { useState } from "react";
import { apiRequest } from "./api.js";
import "./auth.css";

function LoginScreen({ onAuthenticated, adminOnly = false }) {
  const [mode, setMode] = useState("login");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const credentials = Object.fromEntries(formData.entries());
    const body = mode === "login"
      ? { email: credentials.email, password: credentials.password }
      : {
          name: credentials.name,
          age: Number(credentials.age),
          email: credentials.email,
          password: credentials.password,
          height: Number(credentials.height),
          weight: Number(credentials.weight),
        };

    try {
      const session = await apiRequest(`/users/${mode === "login" ? "login" : "register"}`, {
        method: "POST",
        body,
      });
      if (!session.token || !session.user) {
        throw new Error("The server returned an incomplete sign-in response. Please try again.");
      }
      if (mode === "login" && (session.user.role === "admin") !== adminOnly) {
        throw new Error(
          adminOnly
            ? "This account does not have administrator access."
            : "Administrator accounts must use the admin sign-in page.",
        );
      }
      onAuthenticated(session, rememberMe);
    } catch (requestError) {
      setError(requestError.message || "We couldn’t connect just now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

  return (
    <main className="auth-page">
      <a className="skip-link" href="#sign-in">Skip to sign in</a>
      <div className="auth-halo auth-halo-one" />
      <div className="auth-halo auth-halo-two" />
      <div className="auth-frame">
        <header className="auth-header">
          <a className="auth-brand" href="#home" aria-label="Nutrify home">
            <span className="auth-brand-icon"><span /></span>
            <span>nutrify<span className="auth-brand-dot">.</span></span>
          </a>
          <nav className="auth-nav" aria-label="About Nutrify">
            <a href="#approach">Our approach</a>
            <a href="#mindful">Mindful tracking</a>
            <a href={adminOnly ? "/" : "/?admin=1"} className="auth-nav-button">
              {adminOnly ? "User sign in" : "Admin sign in"} <span>↗</span>
            </a>
          </nav>
        </header>

        <div className="auth-layout">
          <section className="auth-story" id="home">
            <p className="auth-eyebrow"><span>✳</span> YOUR DAY, WITH A LITTLE MORE CARE</p>
            <h1>Feel good<br />about <em>what</em><br /><em>fuels you.</em></h1>
            <p className="auth-story-copy">A gentler way to understand your meals, find your rhythm, and make room for the things that make you feel good.</p>
            <div className="auth-values" id="approach">
              <span><i>01</i> Notice what nourishes</span>
              <span><i>02</i> Find your own balance</span>
            </div>
            <div className="auth-food-art" aria-hidden="true">
              <div className="art-glow" />
              <div className="art-plate"><span>🥑</span><span>🥬</span><span>🍊</span><span>🌱</span><span>🫐</span></div>
              <div className="art-ring art-ring-one" />
              <div className="art-ring art-ring-two" />
              <div className="art-chip art-chip-top"><span>✳</span> mindful, not meticulous</div>
              <div className="art-chip art-chip-bottom"><strong>one meal</strong><span>at a time</span></div>
            </div>
            <div className="auth-proof" id="mindful">
              <div className="proof-avatars"><span>J</span><span>M</span><span>A</span><span>+</span></div>
              <p><strong>A little more in tune.</strong><br />A healthier habit starts with you.</p>
              <span className="proof-spark">✳</span>
            </div>
          </section>

          <section className="auth-form-wrap" id="sign-in">
            <div className="auth-form-card">
              <div className="auth-card-top">
                <span className="auth-card-mark">✳</span>
                <span className="auth-card-caption">
                  {adminOnly ? "NUTRIFY ADMINISTRATION" : "YOUR PERSONAL NOURISHMENT SPACE"}
                </span>
              </div>
              <div className="auth-heading">
                <h2>
                  {adminOnly ? "Admin sign in" : mode === "login" ? "Welcome back" : "A fresh beginning"}
                  <span>.</span>
                </h2>
                <p>
                  {adminOnly
                    ? "Sign in with an authorized administrator account."
                    : mode === "login"
                      ? "Pick up right where you left off."
                      : "Let’s make a little space for feeling good."}
                </p>
              </div>

              {!adminOnly && (
                <div className="auth-mode-tabs" role="tablist" aria-label="Account options">
                  <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "selected" : ""} onClick={() => changeMode("login")}>Sign in</button>
                  <button type="button" role="tab" aria-selected={mode === "register"} className={mode === "register" ? "selected" : ""} onClick={() => changeMode("register")}>Create account</button>
                </div>
              )}

              <form className="auth-form" onSubmit={handleSubmit}>
                {mode === "register" && (
                  <>
                    <label className="auth-field">
                      <span>Your name</span>
                      <input name="name" type="text" autoComplete="name" placeholder="How should we call you?" minLength="3" maxLength="70" required />
                    </label>
                    <div className="auth-measurements">
                      <label className="auth-field">
                        <span>Age</span>
                        <div className="input-with-unit"><input name="age" type="number" min="18" max="120" placeholder="18+" required /><small>years</small></div>
                      </label>
                      <label className="auth-field">
                        <span>Height</span>
                        <div className="input-with-unit"><input name="height" type="number" min="1" max="300" placeholder="170" required /><small>cm</small></div>
                      </label>
                      <label className="auth-field">
                        <span>Weight</span>
                        <div className="input-with-unit"><input name="weight" type="number" min="1" max="700" placeholder="65" required /><small>kg</small></div>
                      </label>
                    </div>
                  </>
                )}
                <label className="auth-field">
                  <span>Email address</span>
                  <input name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
                </label>
                <label className="auth-field">
                  <span>Password</span>
                  <input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder={mode === "login" ? "Enter your password" : "At least 8 characters"} minLength="8" required />
                </label>
                {mode === "login" && (
                  <div className="auth-options">
                    <label className="remember-option"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /> <span>Keep me signed in</span></label>
                    <span className="password-note">At least 8 characters</span>
                  </div>
                )}
                {error && <p className="auth-error" role="alert"><span>!</span>{error}</p>}
                <button className="auth-submit" type="submit" disabled={submitting}>
                  {submitting ? "One moment..." : mode === "login" ? "Sign in to your space" : "Create my account"}
                  {!submitting && <span>↗</span>}
                </button>
              </form>

              <div className="auth-divider"><span>MADE FOR YOUR REAL LIFE</span></div>
              <p className="auth-reassurance">
                <span>✳</span>
                {adminOnly ? "Administrator access is limited to authorized accounts." : "No perfect days required. Just you, showing up."}
              </p>
            </div>
            <div className="auth-privacy"><span>♧</span> Your food story is yours. Always.</div>
          </section>
        </div>

        <footer className="auth-footer">
          <span>© {new Date().getFullYear()} NUTRIFY · A LITTLE CARE GOES A LONG WAY</span>
          <span>Eat well. Feel well. <b>✳</b></span>
        </footer>
        <div className="auth-frame-decoration" aria-hidden="true">✳</div>
      </div>
    </main>
  );
}

export default LoginScreen;
