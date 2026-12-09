const formatCurrency = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export default function Summary({ expenses, categories }) {
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);

  const byCategory = categories.map((cat) => {
    const catTotal = expenses
      .filter((e) => e.categoryId === cat.id)
      .reduce((sum, e) => sum + e.amount, 0);
    return { ...cat, total: catTotal };
  });

  return (
    <section className="summary">
      <div className="summary-total">
        <span className="summary-label">Total Pengeluaran</span>
        <span className="summary-value">{formatCurrency(total)}</span>
      </div>
      <div className="summary-breakdown">
        {byCategory.map((cat) => (
          <div key={cat.id} className="summary-item">
            <span className="dot" style={{ backgroundColor: cat.color }} />
            <span className="summary-item-name">{cat.name}</span>
            <span className="summary-item-value">{formatCurrency(cat.total)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}