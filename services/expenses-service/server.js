import express from "express";
import cors from "cors";
import { expenses } from "./data/expenses.js";
import promBundle from "express-prom-bundle";

const app = express();
app.use(cors());
app.use(express.json());

const metricsMiddleware = promBundle({ includeMethod: true, includePath: true });
app.use(metricsMiddleware);

const PORT = process.env.PORT || 4001;

// Health check endpoint, berguna untuk container healthcheck / load balancer
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "expenses-service" });
});

app.get("/expenses", (req, res) => {
  res.json(expenses);
});

app.post("/expenses", (req, res) => {
  const { description, amount, categoryId, date } = req.body;
  if (!description || amount === undefined || !categoryId) {
    return res.status(400).json({ error: "description, amount, and categoryId are required" });
  }
  const newExpense = {
    id: `exp-${Date.now()}`,
    description,
    amount: Number(amount),
    categoryId,
    date: date || new Date().toISOString().slice(0, 10),
  };
  expenses.push(newExpense);
  res.status(201).json(newExpense);
});

app.delete("/expenses/:id", (req, res) => {
  const index = expenses.findIndex((e) => e.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: "expense not found" });
  }
  expenses.splice(index, 1);
  res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`expenses-service listening on port ${PORT}`);
});