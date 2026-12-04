import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

const seedTransactions = [
  { id: 1, title: "Grocery shopping", amount: 86.45, type: "expense", category: "Food", date: "2026-12-03", method: "Card", note: "Weekly groceries", tags: ["home"], recurring: false },
  { id: 2, title: "Monthly salary", amount: 3200, type: "income", category: "Salary", date: "2026-12-01", method: "Bank transfer", note: "December salary", tags: ["work"], recurring: true },
  { id: 3, title: "Electricity bill", amount: 74.2, type: "expense", category: "Bills", date: "2026-12-02", method: "Bank transfer", note: "", tags: ["utilities"], recurring: true },
  { id: 4, title: "Coffee with friends", amount: 18.5, type: "expense", category: "Dining", date: "2026-11-29", method: "Cash", note: "Weekend", tags: ["social"], recurring: false },
  { id: 5, title: "Freelance project", amount: 450, type: "income", category: "Freelance", date: "2026-11-27", method: "Bank transfer", note: "Landing page project", tags: ["work"], recurring: false },
  { id: 6, title: "Bus pass", amount: 32, type: "expense", category: "Transport", date: "2026-11-25", method: "Card", note: "", tags: ["travel"], recurring: true },
  { id: 7, title: "Online course", amount: 49, type: "expense", category: "Education", date: "2026-11-22", method: "Card", note: "React course", tags: ["learning"], recurring: false },
];

const seedBudgets = [
  { id: 1, category: "Food", limit: 350 },
  { id: 2, category: "Transport", limit: 120 },
  { id: 3, category: "Bills", limit: 220 },
  { id: 4, category: "Dining", limit: 150 },
  { id: 5, category: "Shopping", limit: 200 },
];

const categories = ["Food", "Dining", "Transport", "Bills", "Shopping", "Health", "Education", "Entertainment", "Salary", "Freelance", "Other"];
const methods = ["Card", "Cash", "Bank transfer", "Digital wallet"];
const money = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(n || 0));
const today = new Date().toISOString().slice(0, 10);
const monthKey = (date) => String(date || "").slice(0, 7);

function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function App() {
  const [transactions, setTransactions] = useState(() => readStorage("pennywise-transactions", seedTransactions));
  const [budgets, setBudgets] = useState(() => readStorage("pennywise-budgets", seedBudgets));
  const [activeTab, setActiveTab] = useState("overview");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [period, setPeriod] = useState("this-month");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [budgetModal, setBudgetModal] = useState(false);
  const [toast, setToast] = useState("");
  const [form, setForm] = useState({
    title: "", amount: "", type: "expense", category: "Food", date: today,
    method: "Card", note: "", tags: "", recurring: false
  });
  const [budgetForm, setBudgetForm] = useState({ category: "Food", limit: "" });

  useEffect(() => localStorage.setItem("pennywise-transactions", JSON.stringify(transactions)), [transactions]);
  useEffect(() => localStorage.setItem("pennywise-budgets", JSON.stringify(budgets)), [budgets]);

  const filteredTransactions = useMemo(() => {
    const now = new Date();
    return transactions.filter((t) => {
      const matchesQuery = [t.title, t.category, t.note, ...(t.tags || [])].join(" ").toLowerCase().includes(query.toLowerCase());
      const matchesType = typeFilter === "all" || t.type === typeFilter;
      const matchesCategory = categoryFilter === "all" || t.category === categoryFilter;
      const d = new Date(`${t.date}T12:00:00`);
      let matchesPeriod = true;
      if (period === "this-month") matchesPeriod = monthKey(t.date) === `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      if (period === "last-month") {
        const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        matchesPeriod = monthKey(t.date) === `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, "0")}`;
      }
      if (period === "last-30") matchesPeriod = d >= new Date(now.getTime() - 30 * 86400000);
      return matchesQuery && matchesType && matchesCategory && matchesPeriod;
    }).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  }, [transactions, query, typeFilter, categoryFilter, period]);

  const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const monthTransactions = transactions.filter((t) => monthKey(t.date) === currentMonth);
  const income = monthTransactions.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const expenses = monthTransactions.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const balance = income - expenses;
  const totalAllTime = transactions.reduce((s, t) => s + (t.type === "income" ? Number(t.amount) : -Number(t.amount)), 0);

  const categorySpending = categories.filter((c) => !["Salary", "Freelance"].includes(c)).map((category) => ({
    category,
    amount: monthTransactions.filter((t) => t.type === "expense" && t.category === category).reduce((s, t) => s + Number(t.amount), 0)
  })).filter((x) => x.amount > 0).sort((a, b) => b.amount - a.amount);

  const monthlyBars = Array.from({ length: 6 }, (_, i) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - i));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const monthItems = transactions.filter((t) => monthKey(t.date) === key);
    return {
      label: date.toLocaleDateString("en-US", { month: "short" }),
      income: monthItems.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.amount), 0),
      expense: monthItems.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0)
    };
  });
  const maxBar = Math.max(1, ...monthlyBars.flatMap((m) => [m.income, m.expense]));

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  const openAdd = (type = "expense") => {
    setEditing(null);
    setForm({ title: "", amount: "", type, category: type === "income" ? "Salary" : "Food", date: today, method: "Card", note: "", tags: "", recurring: false });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({ ...item, tags: (item.tags || []).join(", ") });
    setModalOpen(true);
  };

  const saveTransaction = (e) => {
    e.preventDefault();
    if (!form.title.trim() || Number(form.amount) <= 0) return;
    const item = { ...form, id: editing ? editing.id : Date.now(), amount: Number(form.amount), tags: form.tags.split(",").map((x) => x.trim()).filter(Boolean) };
    setTransactions((old) => editing ? old.map((t) => t.id === editing.id ? item : t) : [item, ...old]);
    setModalOpen(false);
    notify(editing ? "Transaction updated" : "Transaction added");
  };

  const deleteTransaction = (id) => {
    if (!window.confirm("Delete this transaction?")) return;
    setTransactions((old) => old.filter((t) => t.id !== id));
    notify("Transaction deleted");
  };

  const saveBudget = (e) => {
    e.preventDefault();
    if (Number(budgetForm.limit) <= 0) return;
    setBudgets((old) => {
      const exists = old.find((b) => b.category === budgetForm.category);
      return exists ? old.map((b) => b.category === budgetForm.category ? { ...b, limit: Number(budgetForm.limit) } : b)
        : [...old, { id: Date.now(), category: budgetForm.category, limit: Number(budgetForm.limit) }];
    });
    setBudgetModal(false);
    setBudgetForm({ category: "Food", limit: "" });
    notify("Budget saved");
  };

  const exportCsv = () => {
    const rows = [["Date", "Title", "Type", "Category", "Amount", "Payment method", "Note", "Tags", "Recurring"],
      ...filteredTransactions.map((t) => [t.date, t.title, t.type, t.category, t.amount, t.method, t.note || "", (t.tags || []).join(";"), t.recurring ? "Yes" : "No"])];
    const csv = rows.map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "expense-tracker-transactions.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("CSV exported");
  };

  const spentFor = (category) => monthTransactions.filter((t) => t.type === "expense" && t.category === category).reduce((s, t) => s + Number(t.amount), 0);
  const iconFor = (category) => ({ Food: "🥑", Dining: "☕", Transport: "🚗", Bills: "💡", Shopping: "🛍️", Health: "💊", Education: "📚", Entertainment: "🎬", Salary: "💼", Freelance: "🧑‍💻", Other: "📦" }[category] || "📌");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">p</div><div><strong>pennywise</strong><span>PERSONAL FINANCE</span></div></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          <button className={activeTab === "overview" ? "nav-item active" : "nav-item"} onClick={() => setActiveTab("overview")}><span>▦</span> Overview</button>
          <button className={activeTab === "transactions" ? "nav-item active" : "nav-item"} onClick={() => setActiveTab("transactions")}><span>⇄</span> Transactions</button>
          <button className={activeTab === "budgets" ? "nav-item active" : "nav-item"} onClick={() => setActiveTab("budgets")}><span>◷</span> Budgets</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="tip-card"><span className="tip-icon">✦</span><strong>Small steps add up.</strong><p>Keep an eye on your spending and make your money work for you.</p></div>
          <div className="profile"><div className="avatar">NF</div><div><strong>My workspace</strong><span>Personal account</span></div><span className="dots">···</span></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>{activeTab === "overview" ? "Overview" : activeTab === "transactions" ? "Transactions" : "Budgets"}</strong></div>
          <div className="top-actions"><span className="today-label">{new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span><button className="icon-button" title="Notifications">♧</button><div className="avatar small">NF</div></div>
        </header>

        <div className="page-wrap">
          <section className="page-heading">
            <div><div className="eyebrow">YOUR FINANCES AT A GLANCE</div><h1>{activeTab === "overview" ? "Good to see you again." : activeTab === "transactions" ? "Transactions" : "Your budgets"}</h1><p>{activeTab === "overview" ? "Here's what's happening with your money." : activeTab === "transactions" ? "Search, filter, and manage your money activity." : "Set spending limits and stay on track."}</p></div>
            <div className="heading-actions"><button className="button secondary" onClick={exportCsv}>↓ Export CSV</button><button className="button primary" onClick={() => openAdd("expense")}>＋ Add transaction</button></div>
          </section>

          {activeTab === "overview" && <>
            <section className="stats-grid">
              <div className="stat-card"><div className="stat-top"><span>Total balance</span><span className="stat-icon purple">◈</span></div><strong>{money(totalAllTime)}</strong><small className="muted">Across all recorded activity</small><div className="stat-foot"><span className="positive">●</span> All-time net balance</div></div>
              <div className="stat-card"><div className="stat-top"><span>Income this month</span><span className="stat-icon green">↗</span></div><strong>{money(income)}</strong><small className="muted">Money coming in</small><div className="stat-foot"><span className="positive">●</span> {monthTransactions.filter(t => t.type === "income").length} income entries</div></div>
              <div className="stat-card"><div className="stat-top"><span>Expenses this month</span><span className="stat-icon orange">↘</span></div><strong>{money(expenses)}</strong><small className="muted">Money going out</small><div className="stat-foot"><span className="negative">●</span> {monthTransactions.filter(t => t.type === "expense").length} expense entries</div></div>
              <div className="stat-card"><div className="stat-top"><span>Monthly savings</span><span className="stat-icon blue">✧</span></div><strong>{money(balance)}</strong><small className="muted">Income minus expenses</small><div className="stat-foot"><span className={balance >= 0 ? "positive" : "negative"}>●</span> {income ? Math.round(balance / income * 100) : 0}% savings rate</div></div>
            </section>

            <section className="dashboard-grid">
              <div className="panel chart-panel">
                <div className="panel-heading"><div><h2>Cash flow</h2><p>Income vs. expenses over the last 6 months</p></div><span className="legend"><i className="legend-income"/> Income <i className="legend-expense"/> Expenses</span></div>
                <div className="bar-chart">
                  <div className="y-labels"><span>$3k</span><span>$2k</span><span>$1k</span><span>$0</span></div>
                  <div className="chart-area"><div className="grid-lines"><i/><i/><i/><i/></div><div className="bars">{monthlyBars.map((m) => <div className="bar-group" key={m.label}><div className="bar-pair"><div className="bar income-bar" style={{ height: `${Math.max(2, m.income / maxBar * 100)}%` }} title={`Income ${money(m.income)}`}/><div className="bar expense-bar" style={{ height: `${Math.max(2, m.expense / maxBar * 100)}%` }} title={`Expenses ${money(m.expense)}`}/></div><span>{m.label}</span></div>)}</div></div>
                </div>
              </div>
              <div className="panel category-panel">
                <div className="panel-heading"><div><h2>Spending by category</h2><p>This month's breakdown</p></div><span className="more">···</span></div>
                {categorySpending.length ? <div className="category-list">{categorySpending.slice(0, 5).map((c, i) => <div className="category-row" key={c.category}><div className="category-emoji">{iconFor(c.category)}</div><div className="category-info"><div><strong>{c.category}</strong><span>{money(c.amount)}</span></div><div className="progress-track"><div className={`progress-fill color-${i}`} style={{ width: `${Math.min(100, c.amount / Math.max(expenses, 1) * 100)}%` }}/></div></div></div>)}</div> : <div className="empty-state">No expenses recorded this month yet.</div>}
              </div>
            </section>

            <section className="panel transactions-panel">
              <div className="panel-heading"><div><h2>Recent transactions</h2><p>Your latest money activity</p></div><button className="text-button" onClick={() => setActiveTab("transactions")}>View all transactions →</button></div>
              <TransactionTable items={transactions.slice().sort((a,b) => b.date.localeCompare(a.date) || b.id-a.id).slice(0, 5)} iconFor={iconFor} money={money} onEdit={openEdit} onDelete={deleteTransaction}/>
            </section>
          </>}

          {activeTab === "transactions" && <section className="panel transactions-page">
            <div className="filter-row"><div className="search-box"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search transactions, notes, tags..." /></div><select value={period} onChange={(e) => setPeriod(e.target.value)}><option value="this-month">This month</option><option value="last-month">Last month</option><option value="last-30">Last 30 days</option><option value="all">All time</option></select><select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}><option value="all">All types</option><option value="income">Income</option><option value="expense">Expense</option></select><select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}><option value="all">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}</select></div>
            <div className="table-summary"><strong>{filteredTransactions.length} transactions</strong><span>Click the edit icon to update an entry</span></div>
            <TransactionTable items={filteredTransactions} iconFor={iconFor} money={money} onEdit={openEdit} onDelete={deleteTransaction}/>
            {!filteredTransactions.length && <div className="empty-state">No transactions match these filters. Try changing your search.</div>}
          </section>}

          {activeTab === "budgets" && <section className="panel budgets-panel">
            <div className="panel-heading"><div><h2>Monthly category budgets</h2><p>Track how much you've spent against your limits.</p></div><button className="button primary" onClick={() => setBudgetModal(true)}>＋ Set budget</button></div>
            <div className="budget-grid">{budgets.map((b) => { const spent = spentFor(b.category); const pct = spent / b.limit * 100; return <div className="budget-card" key={b.id}><div className="budget-card-top"><span className="category-emoji">{iconFor(b.category)}</span><button className="more" onClick={() => { setBudgetForm({ category: b.category, limit: b.limit }); setBudgetModal(true); }}>···</button></div><strong>{b.category}</strong><div className="budget-amount"><b>{money(spent)}</b><span>of {money(b.limit)}</span></div><div className="progress-track tall"><div className={`progress-fill ${pct > 100 ? "over-budget" : ""}`} style={{ width: `${Math.min(100, pct)}%` }}/></div><div className="budget-foot"><span>{Math.round(pct)}% used</span><span className={pct > 100 ? "negative" : "muted"}>{pct > 100 ? `${money(spent - b.limit)} over budget` : `${money(b.limit - spent)} left`}</span></div></div>; })}</div>
            {!budgets.length && <div className="empty-state">You haven't set any budgets yet.</div>}
          </section>}
          <footer>Made for mindful money management <span>•</span> Your data stays in this browser</footer>
        </div>
      </main>

      {modalOpen && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setModalOpen(false)}><form className="modal" onSubmit={saveTransaction}><div className="modal-heading"><div><div className="eyebrow">{editing ? "UPDATE ENTRY" : "NEW ENTRY"}</div><h2>{editing ? "Edit transaction" : "Add transaction"}</h2></div><button type="button" className="close-button" onClick={() => setModalOpen(false)}>×</button></div>
        <div className="type-switch"><button type="button" className={form.type === "expense" ? "selected expense-choice" : ""} onClick={() => setForm({ ...form, type: "expense", category: "Food" })}>− Expense</button><button type="button" className={form.type === "income" ? "selected income-choice" : ""} onClick={() => setForm({ ...form, type: "income", category: "Salary" })}>＋ Income</button></div>
        <label>Title<input required autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Grocery shopping"/></label>
        <div className="form-two"><label>Amount<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00"/></label><label>Date<input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}/></label></div>
        <div className="form-two"><label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{categories.filter(c => form.type === "income" ? ["Salary", "Freelance", "Other"].includes(c) : !["Salary", "Freelance"].includes(c)).map(c => <option key={c}>{c}</option>)}</select></label><label>Payment method<select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>{methods.map(m => <option key={m}>{m}</option>)}</select></label></div>
        <label>Notes <span className="optional">Optional</span><textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Add a little context..." rows="2"/></label>
        <label>Tags <span className="optional">Comma separated</span><input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="e.g. home, monthly"/></label>
        <label className="check-label"><input type="checkbox" checked={form.recurring} onChange={(e) => setForm({ ...form, recurring: e.target.checked })}/> Mark as a recurring transaction</label>
        <div className="modal-actions"><button type="button" className="button secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="button primary" type="submit">{editing ? "Save changes" : "Add transaction"}</button></div>
      </form></div>}

      {budgetModal && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setBudgetModal(false)}><form className="modal compact-modal" onSubmit={saveBudget}><div className="modal-heading"><div><div className="eyebrow">SPENDING PLAN</div><h2>Set category budget</h2></div><button type="button" className="close-button" onClick={() => setBudgetModal(false)}>×</button></div><label>Category<select value={budgetForm.category} onChange={(e) => setBudgetForm({ ...budgetForm, category: e.target.value })}>{categories.filter(c => !["Salary", "Freelance"].includes(c)).map(c => <option key={c}>{c}</option>)}</select></label><label>Monthly limit<input type="number" min="1" step="0.01" required value={budgetForm.limit} onChange={(e) => setBudgetForm({ ...budgetForm, limit: e.target.value })} placeholder="e.g. 300"/></label><div className="modal-actions"><button type="button" className="button secondary" onClick={() => setBudgetModal(false)}>Cancel</button><button className="button primary" type="submit">Save budget</button></div></form></div>}
      {toast && <div className="toast">✓ {toast}</div>}
    </div>
  );
}

function TransactionTable({ items, iconFor, money, onEdit, onDelete }) {
  return <div className="table-wrap"><table><thead><tr><th>TRANSACTION</th><th>CATEGORY</th><th>DATE</th><th>PAYMENT</th><th>AMOUNT</th><th></th></tr></thead><tbody>{items.map((t) => <tr key={t.id}><td><div className="transaction-name"><div className="category-emoji">{iconFor(t.category)}</div><div><strong>{t.title}</strong><small>{t.note || (t.recurring ? "Recurring transaction" : (t.tags || []).join(", ") || "—")}</small></div></div></td><td><span className="category-pill">{t.category}</span></td><td className="date-cell">{new Date(`${t.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td><td className="date-cell">{t.method}</td><td className={t.type === "income" ? "amount income-text" : "amount"}>{t.type === "income" ? "+" : "−"}{money(t.amount)}</td><td><div className="row-actions"><button title="Edit" onClick={() => onEdit(t)}>✎</button><button title="Delete" onClick={() => onDelete(t.id)}>×</button></div></td></tr>)}</tbody></table></div>;
}

export default App;
