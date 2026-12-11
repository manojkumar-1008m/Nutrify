const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export async function apiRequest(path, { token, method = "GET", body } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const responseText = await response.text();
  let data;
  try {
    data = responseText ? JSON.parse(responseText) : null;
  } catch {
    data = { message: responseText };
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

export function formatApiDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function toMeal(track) {
  const food = track.foodId && typeof track.foodId === "object" ? track.foodId : null;
  if (!food) return null;

  const quantity = Number(track.quantity) || 1;
  return {
    id: track._id,
    foodId: food._id,
    name: food.name,
    detail: `${quantity} ${quantity === 1 ? "serving" : "servings"} · ${food.category || "Food"}`,
    time: track.createdAt
      ? new Date(track.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
      : "",
    calories: Math.round((Number(food.calories) || 0) * quantity),
    protein: Math.round((Number(food.protein) || 0) * quantity),
    carbs: Math.round((Number(food.carbs) || 0) * quantity),
    fat: Math.round((Number(food.fats) || 0) * quantity),
    emoji: foodEmoji(food),
    color: foodColor(food.category),
    category: mealCategory(track.mealType),
  };
}

export function toFoodOption(food) {
  return {
    id: food._id,
    name: food.name,
    detail: `${food.category || "Food"} · ${food.servingUnit || "serving"}`,
    calories: Number(food.calories) || 0,
    protein: Number(food.protein) || 0,
    carbs: Number(food.carbs) || 0,
    fat: Number(food.fats) || 0,
    emoji: foodEmoji(food),
    color: foodColor(food.category),
  };
}

function mealCategory(category = "") {
  const value = category.toLowerCase();
  if (value.includes("breakfast")) return "Breakfast";
  if (value.includes("lunch")) return "Lunch";
  if (value.includes("dinner")) return "Dinner";
  return "Snack";
}

function foodEmoji(food) {
  const name = food.name.toLowerCase();
  if (name.includes("avocado")) return "🥑";
  if (name.includes("berry") || name.includes("blueber")) return "🫐";
  if (name.includes("salad") || name.includes("vegetable")) return "🥗";
  if (name.includes("mango")) return "🥭";
  if (name.includes("apple")) return "🍎";
  if (name.includes("yogurt") || name.includes("curd")) return "🥣";
  if (name.includes("rice") || name.includes("grain")) return "🍚";
  if (name.includes("chicken") || name.includes("fish") || name.includes("egg")) return "🍳";
  if (food.category === "Fruits") return "🍊";
  if (food.category === "Indian Dishes") return "🍛";
  return "🥣";
}

function foodColor(category = "") {
  if (category === "Fruits") return "peach";
  if (category === "Indian Dishes") return "yellow";
  return "sage";
}
