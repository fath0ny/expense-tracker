import { useEffect, useState } from "react";
import { fetchExpenses, fetchCategories, createExpense, deleteExpense } from "./api.js";
import ExpenseForm from "./components/ExpenseForm.jsx";
import ExpenseList from "./components/ExpenseList.jsx";
import Summary from "./components/Summary.jsx";

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [expensesData, categoriesData] = await Promise.all([
        fetchExpenses(),
        fetchCategories(),
      ]);
      setExpenses(expensesData);
      setCategories(categoriesData);
    } catch (err) {
      setError(
        "Gagal memuat data. Pastikan expenses-service dan categories-service sedang berjalan."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd(expense) {
    const created = await createExpense(expense);
    setExpenses((prev) => [...prev, created]);
  }

  async function handleDelete(id) {
    await deleteExpense(id);
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>💸 Expense Tracker Dashboard</h1>
        <p className="subtitle">
          Microservices demo — frontend + expenses-service + categories-service
        </p>
      </header>

      {loading && <p className="status-text">Memuat data...</p>}
      {error && <p className="status-text error">{error}</p>}

      {!loading && !error && (
        <main className="app-main">
          <Summary expenses={expenses} categories={categories} />
          <ExpenseForm categories={categories} onAdd={handleAdd} />
          <ExpenseList expenses={expenses} categories={categories} onDelete={handleDelete} />
        </main>
      )}
    </div>
  );
}