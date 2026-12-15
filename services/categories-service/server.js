import express from "express";
import cors from "cors";
import { categories } from "./data/categories.js";
import promBundle from "express-prom-bundle";

const app = express();
app.use(cors());
app.use(express.json());

const metricsMiddleware = promBundle({ includeMethod: true, includePath: true });
app.use(metricsMiddleware);

const PORT = process.env.PORT || 4002;

// Health check endpoint, berguna untuk container healthcheck / load balancer
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "categories-service" });
});

app.get("/categories", (req, res) => {
  res.json(categories);
});

app.post("/categories", (req, res) => {
  const { name, color } = req.body;
  if (!name) {
    return res.status(400).json({ error: "name is required" });
  }
  const newCategory = {
    id: `cat-${Date.now()}`,
    name,
    color: color || "#95a5a6",
  };
  categories.push(newCategory);
  res.status(201).json(newCategory);
});

app.listen(PORT, () => {
  console.log(`categories-service listening on port ${PORT}`);
});