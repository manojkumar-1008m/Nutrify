import { useEffect, useMemo, useState } from "react";
import LoginScreen from "./LoginScreen.jsx";
import AdminPanel from "./AdminPanel.jsx";
import { apiRequest, formatApiDate, toFoodOption, toMeal } from "./api.js";

const initialTargets = { calories: 2000, protein: 110, carbs: 240, fat: 70 };
const navItems = [
  { label: "Overview" },
  { label: "My meals" },
  { label: "Log a meal", action: true },
];

function readSession() {
  try {
    const saved = window.sessionStorage.getItem("nutrify-session") || window.localStorage.getItem("nutrify-session");
    const session = saved ? JSON.parse(saved) : null;
    return session?.token && session?.user?.id ? session : null;
  } catch {
    return null;
  }
}

function todayLabel(date) {
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function updateFoodCardTilt(event) {
  if (event.pointerType !== "mouse") return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  card.style.setProperty("--food-card-rotate-x", `${((0.5 - y) * 5).toFixed(2)}deg`);
  card.style.setProperty("--food-card-rotate-y", `${((x - 0.5) * 5).toFixed(2)}deg`);
  card.style.setProperty("--food-card-pointer-x", `${(x * 100).toFixed(1)}%`);
  card.style.setProperty("--food-card-pointer-y", `${(y * 100).toFixed(1)}%`);
}

function resetFoodCardTilt(event) {
  const card = event.currentTarget;
  card.style.setProperty("--food-card-rotate-x", "0deg");
  card.style.setProperty("--food-card-rotate-y", "0deg");
}

function scaledNutrition(value, servings) {
  return Math.round(value * Number(servings) * 10) / 10;
}

function App() {
  const adminLogin = new URLSearchParams(window.location.search).get("admin") === "1";
  const [session, setSession] = useState(() => {
    const savedSession = readSession();
    return adminLogin && savedSession?.user?.role !== "admin" ? null : savedSession;
  });
  const [meals, setMeals] = useState([]);
  const [foods, setFoods] = useState([]);
  const [loadingFoods, setLoadingFoods] = useState(false);
  const [loadingMeals, setLoadingMeals] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [activeNav, setActiveNav] = useState("Overview");
  const [showAddMeal, setShowAddMeal] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [search, setSearch] = useState("");
  const [mealType, setMealType] = useState("Snack");
  const [quantity, setQuantity] = useState(1);
  const [savingFood, setSavingFood] = useState(false);
  const [modalError, setModalError] = useState("");
  const [toast, setToast] = useState("");
  const [apiError, setApiError] = useState("");

  const totals = useMemo(
    () =>
      meals.reduce(
        (sum, meal) => ({
          calories: sum.calories + meal.calories,
          protein: sum.protein + meal.protein,
          carbs: sum.carbs + meal.carbs,
          fat: sum.fat + meal.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 },
      ),
    [meals],
  );

  const foodOptions = useMemo(() => foods.map(toFoodOption), [foods]);
  const filteredFoods = foodOptions.filter((food) =>
    `${food.name} ${food.detail}`.toLowerCase().includes(search.toLowerCase().trim()),
  );
  const remaining = Math.max(initialTargets.calories - totals.calories, 0);
  const calorieProgress = Math.min(totals.calories / initialTargets.calories, 1);
  const groups = ["Breakfast", "Lunch", "Dinner", "Snack"];
  const visibleNavItems = session?.user?.role === "admin"
    ? [...navItems, { label: "Admin", icon: "⚙" }]
    : navItems;
  const firstName = session?.user?.name?.trim().split(/\s+/)[0] || "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  function openAddMeal(type = "Snack") {
    setMealType(type);
    setSearch("");
    setQuantity(1);
    setModalError("");
    setSelectedFood(null);
    setShowAddMeal(true);
  }

  function adjustQuantity(amount) {
    setQuantity((current) => {
      const currentAmount = Number(current);
      const nextAmount = (Number.isFinite(currentAmount) ? currentAmount : 1) + amount;
      return Math.min(100, Math.max(0.1, Math.round(nextAmount * 10) / 10));
    });
  }

  function signOut(message = "") {
    window.localStorage.removeItem("nutrify-session");
    window.sessionStorage.removeItem("nutrify-session");
    setSession(null);
    setMeals([]);
    setFoods([]);
    setApiError("");
    setShowAddMeal(false);
    setSelectedFood(null);
    setActiveNav("Overview");
    if (message) notify(message);
  }

  function handleAuthenticated(nextSession, rememberMe) {
    window.localStorage.removeItem("nutrify-session");
    window.sessionStorage.removeItem("nutrify-session");
    const storage = rememberMe ? window.localStorage : window.sessionStorage;
    storage.setItem("nutrify-session", JSON.stringify(nextSession));
    setSelectedDate(new Date());
    setActiveNav("Overview");
    setSession(nextSession);
    setApiError("");
  }

  useEffect(() => {
    if (!session) return undefined;
    let active = true;
    setLoadingFoods(true);
    apiRequest("/foods/foods", { token: session.token })
      .then((data) => {
        if (active) {
          setFoods(Array.isArray(data) ? data : []);
          setApiError("");
        }
      })
      .catch((error) => {
        if (active) {
          setApiError(error.message);
          if (error.status === 401) signOut("Your session expired. Please sign in again.");
        }
      })
      .finally(() => {
        if (active) setLoadingFoods(false);
      });
    return () => { active = false; };
  }, [session]);

  useEffect(() => {
    if (!session) return undefined;
    let active = true;
    setLoadingMeals(true);
    const date = formatApiDate(selectedDate);
    apiRequest(`/tracks/mytrackwithDate/${encodeURIComponent(session.user.id)}/${date}`, { token: session.token })
      .then((data) => {
        if (active) {
          setMeals(Array.isArray(data) ? data.map(toMeal).filter(Boolean) : []);
          setApiError("");
        }
      })
      .catch((error) => {
        if (active) {
          setMeals([]);
          setApiError(error.message);
          if (error.status === 401) signOut("Your session expired. Please sign in again.");
        }
      })
      .finally(() => {
        if (active) setLoadingMeals(false);
      });
    return () => { active = false; };
  }, [session, selectedDate]);

  async function addFood(food) {
    if (!session) return;
    if (!Number.isFinite(Number(quantity)) || Number(quantity) < 0.1 || Number(quantity) > 100) {
      setModalError("Enter a serving amount between 0.1 and 100.");
      return;
    }
    setSavingFood(true);
    setModalError("");
    try {
      await apiRequest("/tracks/addfoodTrack", {
        token: session.token,
        method: "POST",
        body: {
          foodId: food.id,
          date: formatApiDate(selectedDate),
          quantity: Number(quantity),
          mealType,
        },
      });
      setShowAddMeal(false);
      setSelectedFood(null);
      setSearch("");
      setQuantity(1);
      setApiError("");
      const tracks = await apiRequest(
        `/tracks/mytrackwithDate/${encodeURIComponent(session.user.id)}/${formatApiDate(selectedDate)}`,
        { token: session.token },
      );
      setMeals(Array.isArray(tracks) ? tracks.map(toMeal).filter(Boolean) : []);
      notify(`${food.name} added to ${mealType.toLowerCase()}.`);
    } catch (error) {
      setApiError(error.message);
      setModalError(error.message);
      if (error.status === 401) signOut("Your session expired. Please sign in again.");
    } finally {
      setSavingFood(false);
    }
  }

  async function removeMeal(id) {
    const removedMeal = meals.find((meal) => meal.id === id);
    if (!session || !removedMeal) return;
    try {
      await apiRequest(`/tracks/${encodeURIComponent(id)}`, {
        token: session.token,
        method: "DELETE",
      });
      setMeals((current) => current.filter((meal) => meal.id !== id));
      notify(`${removedMeal.name} removed from your day.`);
    } catch (error) {
      setApiError(error.message);
      if (error.status === 401) signOut("Your session expired. Please sign in again.");
    }
  }

  function moveDate(amount) {
    setSelectedDate((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + amount);
      return next;
    });
  }

  function handleNav(label) {
    if (label === "Log a meal") {
      openAddMeal();
      return;
    }
    if (label === "Admin" && session?.user?.role !== "admin") return;
    setActiveNav(label);
    if (label === "Admin") return;
    if (label === "My meals") {
      document.querySelector(".meals-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (label === "Overview") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const mealSection = (category) => {
    const items = meals.filter((meal) => meal.category === category);

    return (
      <section className="meal-section" key={category}>
        <div className="meal-section-heading">
          <div className="meal-time-label">
            <span className={`meal-dot dot-${category.toLowerCase()}`} />
            <h3>{category}</h3>
            <span className="meal-count">{items.length}</span>
          </div>
          <div className="meal-section-actions">
            {items.length > 0 && (
              <span className="section-calories">
                {items.reduce((sum, meal) => sum + meal.calories, 0)} kcal
              </span>
            )}
            <button type="button" className="add-category-button" onClick={() => openAddMeal(category)}>
              + Add
            </button>
          </div>
        </div>
        {items.length > 0 ? (
          <div className="meal-list">
            {items.map((meal) => (
              <article className="meal-row" key={meal.id}>
                <div className={`food-thumb ${meal.color}`} aria-hidden="true">
                  {meal.emoji}
                </div>
                <div className="meal-info">
                  <strong>{meal.name}</strong>
                  <span>{meal.detail}</span>
                </div>
                <span className="meal-time">{meal.time}</span>
                <strong className="meal-calories">{meal.calories} <small>kcal</small></strong>
                <button
                  type="button"
                  className="remove-meal"
                  aria-label={`Remove ${meal.name}`}
                  onClick={() => removeMeal(meal.id)}
                >
                  ×
                </button>
              </article>
            ))}
          </div>
        ) : null}
      </section>
    );
  };

  if (!session) {
    return (
      <LoginScreen
        key={adminLogin ? "admin" : "user"}
        adminOnly={adminLogin}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#overview" onClick={() => handleNav("Overview")}>
          <span className="brand-mark"><span /></span>
          <span>nutrify<span className="brand-period"> </span></span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          {visibleNavItems.map((item) => (
            <button
              type="button"
              key={item.label}
              className={`nav-link ${activeNav === item.label ? "active" : ""} ${item.action ? "nav-action" : ""}`}
              aria-current={activeNav === item.label ? "page" : undefined}
              onClick={() => handleNav(item.label)}
            >
              {item.label}
              {item.label === "My meals" && <span className="nav-count">{meals.length}</span>}
            </button>
          ))}
        </nav>
        <div className="header-actions">
          <span className="today-pill"><span /> Your daily check-in</span>
          <button type="button" className="profile-button" onClick={() => signOut("You’ve signed out.")} aria-label={`Sign out ${session.user.name}`}>
            <span className="avatar">{session.user.name.slice(0, 1).toUpperCase()}</span>
            <span className="profile-copy"><strong>{session.user.name}</strong><small>Sign out</small></span>
            <span className="profile-more">↗</span>
          </button>
        </div>
      </header>

      <main className="main-area" id="overview">
        <div className="page-content">
          {activeNav === "Admin" && session.user.role === "admin" ? (
            <AdminPanel
              session={session}
              foodCount={foods.length}
              onFoodAdded={(food) => setFoods((current) => [food, ...current.filter((item) => item._id !== food._id)])}
            />
          ) : (
            <>
          <section className="welcome-row">
            <div>
              <p className="eyebrow"><span className="eyebrow-star">✳</span> A LITTLE MORE IN TUNE</p>
              <h1>{greeting}, {firstName}<span className="title-period">.</span></h1>
              <p className="welcome-subtitle">A little progress adds up. Here’s how your day is shaping up.</p>
              <button type="button" className="hero-action" onClick={() => openAddMeal()}>
                <span>＋</span> Log a meal
              </button>
            </div>
            <div className="hero-sticker" aria-hidden="true">
              <span className="hero-sticker-fruit">🍅</span>
              <span className="hero-sticker-mark">✳</span>
              <span className="hero-sticker-caption">A fresh start<br />for your day</span>
            </div>
            <div className="date-switcher" aria-label="Choose a date">
              <button type="button" aria-label="Previous day" onClick={() => moveDate(-1)}>‹</button>
              <span>{todayLabel(selectedDate)}</span>
              <button type="button" aria-label="Next day" onClick={() => moveDate(1)}>›</button>
            </div>
          </section>

          {apiError && (
            <div className="api-error-banner" role="alert">
              <span>{apiError}</span>
              <button type="button" onClick={() => window.location.reload()}>Try again</button>
            </div>
          )}

          <section className="top-grid" aria-label={`Nutrition overview for ${todayLabel(selectedDate)}`}>
            <article className="calorie-card">
              <div className="calorie-card-top">
                <div>
                  <span className="card-kicker">YOUR DAILY INTAKE</span>
                  <h2>Calories</h2>
                </div>
              </div>
              <div className="calorie-content">
                <div className="calorie-ring" style={{ "--progress": `${calorieProgress * 100}%` }}>
                  <div className="ring-inner">
                    <span className="ring-leaf">✳</span>
                    <strong>{totals.calories.toLocaleString()}</strong>
                    <span>of {initialTargets.calories.toLocaleString()} kcal</span>
                  </div>
                </div>
                <div className="calorie-summary">
                  <div className="summary-icon">⌁</div>
                  <p><strong>{remaining.toLocaleString()}</strong> kcal left</p>
                  <span>You’re right on your way.<br />Keep listening to your body.</span>
                  <div className="summary-rule"><span style={{ width: `${calorieProgress * 100}%` }} /></div>
                  <div className="summary-scale"><span>0 kcal</span><span>{initialTargets.calories.toLocaleString()} kcal</span></div>
                </div>
              </div>
              <div className="calorie-card-foot">
                <span><i className="pulse-dot" /> Daily calorie goal</span>
                <strong>{initialTargets.calories.toLocaleString()} kcal</strong>
              </div>
            </article>

            <article className="macro-card">
              <div className="card-heading">
                <div>
                  <span className="card-kicker">THE GOOD STUFF</span>
                  <h2>Macros <span>·</span> so far</h2>
                </div>
              </div>
              <div className="macro-list">
                <MacroRow label="Protein" value={totals.protein} target={initialTargets.protein} color="protein" />
                <MacroRow label="Carbohydrates" value={totals.carbs} target={initialTargets.carbs} color="carbs" />
                <MacroRow label="Healthy fats" value={totals.fat} target={initialTargets.fat} color="fats" />
              </div>
              <div className="macro-foot"><span>Daily targets</span><span>Looking balanced <b>✳</b></span></div>
            </article>
          </section>

          <section className="lower-grid">
            <article className="meals-card">
              <div className="section-heading">
                <div>
                  <span className="card-kicker">THE DAY, PLATED</span>
                  <h2>What you’ve eaten</h2>
                </div>
                <button type="button" className="add-meal-button" onClick={() => openAddMeal()}>
                  <span>＋</span> Log a meal
                </button>
              </div>
              <div className="meal-date-line">
                <span>{todayLabel(selectedDate)}</span>
                <span className="meal-date-line-right">
                  {loadingMeals ? "Updating your log" : meals.length ? "Your meals for this day" : "Ready when you are"}
                  <span className="tiny-flower">✳</span>
                </span>
              </div>
              {loadingMeals ? (
                <div className="meal-loading" role="status">Loading your meals…</div>
              ) : meals.length ? (
                <div className="meal-sections">
                  {groups.filter((group) => meals.some((meal) => meal.category === group)).map(mealSection)}
                </div>
              ) : (
                <div className="meal-empty-state">
                  <span className="meal-empty-illustration" aria-hidden="true">🍽️</span>
                  <div>
                    <h3>Your food log starts here</h3>
                    <p>Add your first meal to see your day take shape.</p>
                  </div>
                  <button type="button" className="add-meal-button" onClick={() => openAddMeal()}>
                    <span>＋</span> Add your first meal
                  </button>
                </div>
              )}
            </article>

            <div className="side-column">
              <article className="streak-card">
                <div className="streak-top">
                  <span className="streak-icon">✳</span>
                  <span className="streak-label">TODAY’S LITTLE WINS</span>
                  <span className="streak-more" aria-hidden="true">✳</span>
                </div>
                <div className="streak-number">{meals.length} <span>{meals.length === 1 ? "meal" : "meals"}</span></div>
                <p>{meals.length
                  ? `You’ve logged ${meals.length} ${meals.length === 1 ? "meal" : "meals"} today. Every little choice counts.`
                  : "Your day is a blank page. Start wherever you are."}</p>
                <div className="week-dots" aria-label="Meals logged by time of day">
                  {groups.map((group) => {
                    const hasMeal = meals.some((meal) => meal.category === group);
                    return (
                    <span className={hasMeal ? "complete" : ""} key={group}>
                      <i>{hasMeal ? "✓" : ""}</i>{group.slice(0, 1)}
                    </span>
                    );
                  })}
                </div>
                <span className="streak-decoration">✳</span>
              </article>

              <article className="tip-card">
                <div className="tip-topline"><span>YOUR DAILY NOURISHMENT</span><span className="tip-sun">☼</span></div>
                <h3>Good food.<br /><em>Good mood.</em></h3>
                <p>Pairing plants with protein can help keep your energy feeling steady.</p>
                <div className="tip-bottom"><span>ONE SMALL THOUGHT</span><span>✳</span></div>
                <div className="tip-orb tip-orb-one" />
                <div className="tip-orb tip-orb-two" />
              </article>
            </div>
          </section>
            </>
          )}
        </div>
      </main>

      <footer className="app-footer">
        <div className="app-footer-main">
          <div className="app-footer-brand">
            <a className="app-footer-logo" href="#overview" onClick={() => handleNav("Overview")} aria-label="Nutrify, return to overview">
              <span className="app-footer-mark"><span /></span>
              <span>Nutrify<span className="app-footer-period">.</span></span>
            </a>
            <p>A little more in tune with what fuels you, one meal at a time.</p>
            <span className="app-footer-promise"><b>✳</b> Mindful, not meticulous.</span>
          </div>
          <nav className="app-footer-links" aria-label="Footer navigation">
            <h2>YOUR SPACE</h2>
            <button type="button" onClick={() => handleNav("Overview")}>Overview</button>
            <button type="button" onClick={() => handleNav("My meals")}>My meals</button>
            <button type="button" onClick={() => openAddMeal()}>Log a meal</button>
          </nav>
          <div className="app-footer-links">
            <h2>ACCOUNT</h2>
            {session.user.role === "admin" && (
              <button type="button" onClick={() => handleNav("Admin")}>Admin studio</button>
            )}
            <button type="button" onClick={() => signOut("You’ve signed out.")}>Sign out</button>
          </div>
          <div className="app-footer-cta">
            <span>ONE SMALL STEP</span>
            <strong>Every meal is a fresh start.</strong>
            <button type="button" onClick={() => openAddMeal()}>
              Log a meal <span aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
        <div className="app-footer-bottom">
          <span>© {new Date().getFullYear()} NUTRIFY</span>
          <span>Made for feeling good, not being perfect.</span>
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            Back to top <span aria-hidden="true">↑</span>
          </button>
        </div>
      </footer>

      {showAddMeal && selectedFood ? (
        <div className="meal-fullscreen-backdrop">
          <section className="food-profile-page" role="dialog" aria-modal="true" aria-labelledby="food-profile-title">
            <header className="food-profile-header">
              <button type="button" className="food-profile-back" onClick={() => {
                setSelectedFood(null);
                setModalError("");
              }}>
                <span aria-hidden="true">←</span> Food library
              </button>
              <span className="food-profile-brand">NUTRIFY <i>✳</i></span>
              <button type="button" className="food-profile-close" aria-label="Close meal logger" onClick={() => {
                setShowAddMeal(false);
                setSelectedFood(null);
              }}>×</button>
            </header>
            <div className="food-profile-layout">
              <div className={`food-profile-visual ${selectedFood.color}`}>
                <span className="food-profile-visual-kicker">A LITTLE NOURISHMENT</span>
                <span className="food-profile-emoji" aria-hidden="true">{selectedFood.emoji}</span>
                <span className="food-profile-orbit food-profile-orbit-one" />
                <span className="food-profile-orbit food-profile-orbit-two" />
                <span className="food-profile-visual-caption">{selectedFood.detail}</span>
              </div>
              <div className="food-profile-details">
                <span className="food-profile-kicker">YOUR FOOD, YOUR WAY</span>
                <h1 id="food-profile-title">{selectedFood.name}</h1>
                <p className="food-profile-serving">{selectedFood.detail} · per serving</p>
                <div className="food-profile-calories">
                  <strong>{scaledNutrition(selectedFood.calories, quantity)}</strong>
                  <span><b>kcal</b><small>for {quantity || 0} {Number(quantity) === 1 ? "serving" : "servings"}</small></span>
                </div>
                <div className="food-profile-macros" aria-label="Nutrition estimate">
                  <div><strong>{scaledNutrition(selectedFood.protein, quantity)}g</strong><span>Protein</span></div>
                  <div><strong>{scaledNutrition(selectedFood.carbs, quantity)}g</strong><span>Carbs</span></div>
                  <div><strong>{scaledNutrition(selectedFood.fat, quantity)}g</strong><span>Fat</span></div>
                </div>
                <div className="food-profile-controls">
                  <div className="meal-type-field">
                    <span className="meal-control-label">Add this to</span>
                    <div className="meal-type-selector" role="group" aria-label="Choose a meal">
                      {["Breakfast", "Lunch", "Dinner", "Snack"].map((type) => (
                        <button type="button" key={type} aria-pressed={mealType === type} className={mealType === type ? "selected" : ""} onClick={() => setMealType(type)}>
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="quantity-picker">
                    <span className="meal-control-label">How much?</span>
                    <span className="quantity-stepper">
                      <button type="button" aria-label="Decrease serving amount" onClick={() => adjustQuantity(-0.5)}>−</button>
                      <input type="number" min="0.1" max="100" step="0.1" value={quantity} onChange={(event) => setQuantity(event.target.value)} aria-label="Serving amount" />
                      <span>servings</span>
                      <button type="button" aria-label="Increase serving amount" onClick={() => adjustQuantity(0.5)}>＋</button>
                    </span>
                  </label>
                  {modalError && <p className="modal-error" role="alert">{modalError}</p>}
                  <button type="button" className="food-profile-add" disabled={savingFood} onClick={() => addFood(selectedFood)}>
                    {savingFood ? "Adding to your day…" : <>Add to {mealType.toLowerCase()} <span aria-hidden="true">↗</span></>}
                  </button>
                </div>
                <p className="food-profile-note">Nutrition values are estimates per serving.</p>
              </div>
            </div>
          </section>
        </div>
      ) : showAddMeal && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowAddMeal(false);
        }}>
          <section className="meal-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-heading">
              <div>
                <span className="card-kicker">A LITTLE SOMETHING GOOD</span>
                <h2 id="modal-title">Add to your day<span className="title-period">.</span></h2>
              </div>
              <button type="button" className="modal-close" aria-label="Close dialog" onClick={() => setShowAddMeal(false)}>×</button>
            </div>
            <label className="search-field">
              <span>⌕</span>
              <input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a food or ingredient..." />
            </label>
            <div className="meal-type-field">
              <span className="meal-control-label">Add this to</span>
              <div className="meal-type-selector" role="group" aria-label="Choose a meal">
                {["Breakfast", "Lunch", "Dinner", "Snack"].map((type) => (
                  <button type="button" key={type} aria-pressed={mealType === type} className={mealType === type ? "selected" : ""} onClick={() => setMealType(type)}>
                    {type}
                  </button>
                ))}
              </div>
            </div>
            <label className="quantity-picker">
              <span className="meal-control-label">How much?</span>
              <span className="quantity-stepper">
                <button type="button" aria-label="Decrease serving amount" onClick={() => adjustQuantity(-0.5)}>−</button>
                <input type="number" min="0.1" max="100" step="0.1" value={quantity} onChange={(event) => setQuantity(event.target.value)} aria-label="Serving amount" />
                <span>servings</span>
                <button type="button" aria-label="Increase serving amount" onClick={() => adjustQuantity(0.5)}>＋</button>
              </span>
            </label>
            {modalError && <p className="modal-error" role="alert">{modalError}</p>}
            <div className="food-picker-heading">
              <span>{search ? "MATCHING FOODS" : "A FEW FAVOURITES"}</span>
              <span>{filteredFoods.length} options</span>
            </div>
            <div className="food-picker-list profile-food-grid">
              {loadingFoods ? (
                <div className="no-foods"><span>✳</span><strong>Finding your food library...</strong></div>
              ) : filteredFoods.length ? filteredFoods.map((food) => (
              <button
                type="button"
                className="food-option profile-food-card"
                key={food.id}
                disabled={savingFood}
                onPointerMove={updateFoodCardTilt}
                onPointerLeave={resetFoodCardTilt}
                onClick={() => {
                  setSelectedFood(food);
                  setModalError("");
                }}
                aria-label={`View ${food.name}, ${food.calories} calories per serving`}
              >
                <span className={`profile-food-art ${food.color}`} aria-hidden="true">
                  <span>{food.emoji}</span>
                  <span className="profile-food-holo" />
                </span>
                <span className="food-option-info"><strong>{food.name}</strong><small>{food.detail}</small></span>
                <span className="food-option-calories">{food.calories} <small>kcal</small></span>
                <span className="food-option-add">View</span>
              </button>
              )) : (
                <div className="no-foods"><span>☼</span><strong>{foods.length ? "Nothing on the menu just yet." : "Your food library is empty."}</strong><small>{foods.length ? "Try another search to find a favourite." : "Ask an admin to add foods to your library."}</small></div>
              )}
            </div>
            <p className="modal-footnote">A gentle reminder: these are estimates, not rules.</p>
          </section>
        </div>
      )}
      {toast && <div className="toast-message" role="status"><span>✳</span>{toast}</div>}
    </div>
  );
}

function MacroRow({ label, value, target, color }) {
  const progress = Math.min(value / target, 1);
  return (
    <div className="macro-row">
      <div className="macro-row-top">
        <span className={`macro-dot ${color}`} />
        <span className="macro-name">{label}</span>
        <strong>{value}<small> / {target}g</small></strong>
      </div>
      <div className="macro-track"><span className={color} style={{ width: `${Math.max(progress * 100, 2)}%` }} /></div>
      <div className="macro-row-bottom"><span>{Math.max(target - value, 0)}g to go</span><span>{Math.round(progress * 100)}%</span></div>
    </div>
  );
}

export default App;
