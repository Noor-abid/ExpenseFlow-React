# Pennywise — React Expense Tracker (Frontend Only)

A responsive, front-end-only expense tracking dashboard built with React and CSS.

## Features
1. Dashboard overview
2. Total balance summary
3. Monthly income tracking
4. Monthly expense tracking
5. Monthly savings and savings-rate calculation
6. Add transactions
7. Edit transactions
8. Delete transactions
9. Income and expense transaction types
10. Expense categories
11. Payment methods
12. Transaction dates
13. Notes on transactions
14. Tags on transactions
15. Recurring transaction marker
16. Search transactions
17. Filter by type, category, and time period
18. Monthly cash-flow chart
19. Category spending breakdown
20. Category budgets with progress and overspending indicator
21. Export filtered transactions to CSV
22. Browser localStorage persistence
23. Responsive layout for smaller screens

## Run locally
1. Install Node.js.
2. Open this folder in a terminal.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local URL shown by Vite.

## Notes
- This is a frontend demo. It does not include a backend, authentication, bank connection, or cloud sync.
- Data is saved in the current browser using localStorage.
- The demo starts with sample transactions and budgets. You can edit or delete them.
- The dashboard currency is set to USD in `App.jsx`. Change `currency: "USD"` in the `money` formatter if required.
