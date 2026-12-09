const EXPENSES_API_URL = import.meta.env.VITE_EXPENSES_API_URL || "http://localhost:4001";
const CATEGORIES_API_URL = import.meta.env.VITE_CATEGORIES_API_URL || "http://localhost:4002";

export async function fetchExpenses() {
  const res = await fetch(`${EXPENSES_API_URL}/expenses`);
  if (!res.ok) throw new Error("Failed to fetch expenses");
  return res.json();
}

export async function createExpense(expense) {
  const res = await fetch(`${EXPENSES_API_URL}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(expense),
  });
  if (!res.ok) throw new Error("Failed to create expense");
  return res.json();
}

export async function deleteExpense(id) {
  const res = await fetch(`${EXPENSES_API_URL}/expenses/${id}`, { method: "DELETE" });
  if (!res.ok && res.status !== 204) throw new Error("Failed to delete expense");
}

export async function fetchCategories() {
  const res = await fetch(`${CATEGORIES_API_URL}/categories`);
  if (!res.ok) throw new Error("Failed to fetch categories");
  return res.json();
}