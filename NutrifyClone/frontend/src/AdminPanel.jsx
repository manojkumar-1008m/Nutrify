import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "./api.js";
import "./admin.css";

const nutritionFields = [
  { name: "calories", label: "Calories", unit: "kcal" },
  { name: "protein", label: "Protein", unit: "g" },
  { name: "carbs", label: "Carbohydrates", unit: "g" },
  { name: "fats", label: "Fats", unit: "g" },
  { name: "fiber", label: "Fiber", unit: "g" },
  { name: "Sugar", label: "Sugar", unit: "g" },
  { name: "saturatedFat", label: "Saturated fat", unit: "g" },
  { name: "cholestrol", label: "Cholesterol", unit: "mg" },
  { name: "sodium", label: "Sodium", unit: "mg" },
  { name: "potassium", label: "Potassium", unit: "mg" },
  { name: "vitaminC", label: "Vitamin C", unit: "mg" },
  { name: "calcium", label: "Calcium", unit: "mg" },
  { name: "iron", label: "Iron", unit: "mg" },
];

function AdminPanel({ session, foodCount, onFoodAdded }) {
  const [activeTab, setActiveTab] = useState("food");
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userError, setUserError] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [savingFood, setSavingFood] = useState(false);
  const [foodMessage, setFoodMessage] = useState("");
  const [foodError, setFoodError] = useState("");

  async function loadUsers() {
    setLoadingUsers(true);
    setUserError("");
    try {
      const data = await apiRequest("/users", { token: session.token });
      setUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      setUserError(error.message);
    } finally {
      setLoadingUsers(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, [session.token]);

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) =>
      `${user.name} ${user.email}`.toLowerCase().includes(query),
    );
  }, [users, userSearch]);

  async function handleFoodSubmit(event) {
    event.preventDefault();
    setSavingFood(true);
    setFoodError("");
    setFoodMessage("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    const food = Object.fromEntries(formData.entries());
    nutritionFields.forEach(({ name }) => {
      food[name] = Number(food[name]);
    });
    if (!food.image) delete food.image;

    try {
      const result = await apiRequest("/foods/addFood", {
        token: session.token,
        method: "POST",
        body: food,
      });
      onFoodAdded(result.food);
      setFoodMessage(`${result.food.name} is now in the food library.`);
      form.reset();
    } catch (error) {
      setFoodError(error.message);
    } finally {
      setSavingFood(false);
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-welcome">
        <div>
          <p className="eyebrow"><span className="eyebrow-star">✳</span> THE PEOPLE &amp; PLATES BEHIND NUTRIFY</p>
          <h1>Admin studio<span className="title-period">.</span></h1>
          <p className="welcome-subtitle">Keep the food library fresh and look after your community.</p>
        </div>
        <span className="admin-role-chip"><span /> ADMIN ACCESS</span>
      </header>

      <section className="admin-stats" aria-label="Administration summary">
        <article className="admin-stat-card">
          <span className="admin-stat-icon">♧</span>
          <div><small>COMMUNITY</small><strong>{users.length}</strong><span>registered members</span></div>
        </article>
        <article className="admin-stat-card">
          <span className="admin-stat-icon">✳</span>
          <div><small>FOOD LIBRARY</small><strong>{foodCount}</strong><span>nourishing options</span></div>
        </article>
        <div className="admin-stat-note"><span>✦</span><p>A thoughtful library<br />makes each meal easier.</p></div>
      </section>

      <section className="admin-workspace">
        <div className="admin-tabs" role="tablist" aria-label="Admin tools">
          <button type="button" role="tab" aria-selected={activeTab === "food"} className={activeTab === "food" ? "selected" : ""} onClick={() => setActiveTab("food")}>
            <span>＋</span> Add a food
          </button>
          <button type="button" role="tab" aria-selected={activeTab === "users"} className={activeTab === "users" ? "selected" : ""} onClick={() => setActiveTab("users")}>
            <span>♧</span> User details <b>{users.length}</b>
          </button>
        </div>

        {activeTab === "food" ? (
          <section className="admin-panel-card">
            <div className="admin-panel-heading">
              <div><span className="card-kicker">GROW THE GOOD STUFF</span><h2>Add to the food library</h2><p>Share nutrition details so members can log this food.</p></div>
              <span className="admin-panel-spark">✳</span>
            </div>
            <form className="admin-food-form" onSubmit={handleFoodSubmit}>
              <div className="admin-food-basics">
                <label className="admin-field admin-field-wide">
                  <span>Food name</span>
                  <input name="name" type="text" minLength="3" maxLength="100" placeholder="e.g. Mango lassi" required />
                </label>
                <label className="admin-field">
                  <span>Category</span>
                  <select name="category" defaultValue="Fruits" required>
                    <option value="Fruits">Fruits</option>
                    <option value="Indian Dishes">Indian Dishes</option>
                    <option value="Grains">Grains</option>
                  </select>
                </label>
                <label className="admin-field">
                  <span>Serving unit</span>
                  <input name="servingUnit" type="text" maxLength="30" defaultValue="g" required />
                </label>
                <label className="admin-field admin-field-wide">
                  <span>Image URL <small>Optional</small></span>
                  <input name="image" type="url" maxLength="500" placeholder="https://example.com/food.jpg" />
                </label>
                <label className="admin-field">
                  <span>Food type</span>
                  <select name="foodType" defaultValue="Vegetrian" required>
                    <option value="Vegetrian">Vegetarian</option>
                    <option value="Non-Vegetarian">Non-vegetarian</option>
                  </select>
                </label>
              </div>

              <div className="nutrition-form-heading"><span>NUTRITION PER SERVING</span><span>Unmeasured nutrients are set to 0; adjust as needed.</span></div>
              <div className="nutrition-fields">
                {nutritionFields.map((field) => (
                  <label className="admin-field" key={field.name}>
                    <span>{field.label}</span>
                    <div className="admin-number-input">
                      <input
                        name={field.name}
                        type="number"
                        min="0"
                        max="100000"
                        step="0.1"
                        placeholder="0"
                        defaultValue={["calories", "protein", "carbs", "fats"].includes(field.name) ? "" : "0"}
                        required
                      />
                      <small>{field.unit}</small>
                    </div>
                  </label>
                ))}
              </div>
              {foodError && <p className="admin-form-error" role="alert">{foodError}</p>}
              {foodMessage && <p className="admin-form-success" role="status"><span>✓</span>{foodMessage}</p>}
              <div className="admin-form-footer">
                <span>Nutrition data is saved to your shared food library.</span>
                <button type="submit" className="admin-submit" disabled={savingFood}>
                  {savingFood ? "Adding food..." : "Add food to library"} {!savingFood && <span>↗</span>}
                </button>
              </div>
            </form>
          </section>
        ) : (
          <section className="admin-panel-card users-panel">
            <div className="admin-panel-heading">
              <div><span className="card-kicker">YOUR COMMUNITY</span><h2>Member details</h2><p>Account information shared with Nutrify administrators.</p></div>
              <button type="button" className="users-refresh" onClick={loadUsers} disabled={loadingUsers}>{loadingUsers ? "Loading..." : "↻ Refresh"}</button>
            </div>
            <label className="user-search"><span>⌕</span><input value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="Search by name or email..." /></label>
            {userError && <div className="admin-users-error" role="alert"><span>{userError}</span><button type="button" onClick={loadUsers}>Try again</button></div>}
            <div className="users-table-wrap">
              <table className="users-table">
                <thead><tr><th>MEMBER</th><th>AGE</th><th>HEIGHT</th><th>WEIGHT</th><th>ROLE</th><th>JOINED</th></tr></thead>
                <tbody>
                  {loadingUsers && !users.length ? (
                    <tr><td className="users-empty" colSpan="6">Loading member details...</td></tr>
                  ) : filteredUsers.length ? filteredUsers.map((user) => (
                    <tr key={user._id}>
                      <td><div className="user-identity"><span>{user.name?.slice(0, 1).toUpperCase() || "?"}</span><div><strong>{user.name}</strong><small>{user.email}</small></div></div></td>
                      <td>{user.age} <small>yrs</small></td>
                      <td>{user.height} <small>cm</small></td>
                      <td>{user.weight} <small>kg</small></td>
                      <td><span className={`user-role-badge ${user.role === "admin" ? "admin" : ""}`}>{user.role}</span></td>
                      <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}</td>
                    </tr>
                  )) : (
                    <tr><td className="users-empty" colSpan="6">{userError ? "Member details are unavailable." : "No members match that search."}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="user-data-note"><span>♧</span> Passwords and private credentials are never included in this view.</p>
          </section>
        )}
      </section>
    </div>
  );
}

export default AdminPanel;
