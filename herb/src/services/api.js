import API_BASE_URL from "./config";

// ─── Auth ───────────────────────────────────────────────
export const loginUser = async (email, password) => {
  const res = await fetch(`${API_BASE_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error("Login failed");
  return res.json();
};

export const registerUser = async (userData) => {
  const res = await fetch(`${API_BASE_URL}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData),
  });
  if (!res.ok) throw new Error("Registration failed");
  return res.json();
};

// ─── Plant Prediction ───────────────────────────────────
export const predictPlant = async (imageFile) => {
  const formData = new FormData();
  formData.append("file", imageFile);

  const res = await fetch(`${API_BASE_URL}/predict`, {
    method: "POST",
    body: formData, // Don't set Content-Type — browser sets it with boundary
  });
  if (!res.ok) throw new Error("Prediction failed");
  return res.json();
};

// ─── Train Model ────────────────────────────────────────
export const trainModel = async () => {
  const res = await fetch(`${API_BASE_URL}/train`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Training failed");
  return res.json();
};

// ─── Plants Reference ───────────────────────────────────
export const getAllPlants = async () => {
  const res = await fetch(`${API_BASE_URL}/plants`);
  if (!res.ok) throw new Error("Failed to fetch plants");
  return res.json();
};

// ─── Reports ────────────────────────────────────────────
export const getReports = async () => {
  const res = await fetch(`${API_BASE_URL}/reports`);
  if (!res.ok) throw new Error("Failed to fetch reports");
  return res.json();
};