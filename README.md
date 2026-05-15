# 💰 Expense & Budget Visualizer

A clean, client-side web app to track your daily spending and visualize it by category — no backend, no setup required.

## Features

- **Add transactions** with item name, amount, and category (Food, Transport, Fun)
- **Live total balance** updates instantly on every add/delete
- **Scrollable transaction list** with delete support
- **Doughnut chart** (Chart.js) showing spending distribution by category
- **Persistent storage** via browser LocalStorage — data survives page refreshes

## Project Structure

```
├── index.html
├── css/
│   └── style.css
└── js/
    └── app.js
```

## Tech Stack

- HTML5
- CSS3 (no frameworks)
- Vanilla JavaScript (ES6+)
- [Chart.js 4](https://www.chartjs.org/) via CDN

## Usage

Just open `index.html` in any modern browser. No build step or server needed.
