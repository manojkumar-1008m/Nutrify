# Nutrify

Nutrify is a nutrition tracker with an Express/MongoDB API and a React dashboard.

## Run locally

1. Configure the backend environment with `MONGO_URL` and `secret_key`. The server defaults to port `3000`; `PORT` or `port` can override it.
2. From the workspace folder, install the app dependencies with `npm install --prefix NutrifyClone` and the frontend dependencies with `npm install --prefix NutrifyClone/frontend`.
3. Run `npm start` from the workspace folder to start both the API and the dashboard. The API runs on port `3000` and the Vite dashboard on port `5173`; stopping the command stops both.

The Vite development server proxies `/api` requests to `http://localhost:3000`. If the API uses a different address, set `VITE_API_BASE_URL` in the frontend environment to its `/api` URL.

## Using the dashboard

Create an account from the sign-in page with your name, age, email, password, height in centimetres, and weight in kilograms. Sign-in and registration return a JWT used for authenticated food-library and meal-tracking requests. The “Keep me signed in” option stores the session across browser restarts; otherwise, the session lasts only for the current browser session.

Foods must already exist in the database to be available in the meal picker. Daily food entries are stored against the signed-in user and selected date. Nutrition goal numbers are dashboard defaults; logged food and meal totals come from the API.

## Admin access

Public registration always creates a regular user. To grant admin access, promote a trusted existing account in MongoDB, then have that person sign out and sign in again so their JWT includes the updated role:

```javascript
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
```

Admins can sign in from the frontend at `/?admin=1`; regular users continue to use the standard sign-in page. The admin page checks the account role after authentication. Admins see an Admin page where they can add foods and review member names, email addresses, age, height, weight, role, and join date. Passwords are excluded from the user-list API response. Both admin API routes enforce the role on the server.
