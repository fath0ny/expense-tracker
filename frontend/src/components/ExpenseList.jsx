const formatCurrency = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export default function ExpenseList({ expenses, categories, onDelete }) {
  const getCategory = (id) => categories.find((c) => c.id === id);

  return (
    <ul className="expense-list">
      {expenses.map((exp) => {
        const cat = getCategory(exp.categoryId);
        return (
          <li key={exp.id} className="expense-item">
            <div className="expense-info">
              <span className="dot" style={{ backgroundColor: cat?.color || "#999" }} />
              <div>
                <p className="expense-description">{exp.description}</p>
                <p className="expense-meta">
                  {cat?.name || "Tanpa kategori"} • {exp.date}
                </p>
              </div>
            </div>
            <div className="expense-actions">
              <span className="expense-amount">{formatCurrency(exp.amount)}</span>
              <button className="delete-btn" onClick={() => onDelete(exp.id)}>
                ✕
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}