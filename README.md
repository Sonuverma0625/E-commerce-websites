# DarksideE E-commerce Website

An e-commerce application with a static HTML/CSS/JavaScript frontend and a Node.js, Express, and SQLite backend.

## Project structure

```text
.
|-- frontend/
|   |-- photo/
|   |-- index.html
|   |-- about.html
|   |-- blog.html
|   |-- cart.html
|   |-- contact.html
|   |-- shop.html
|   |-- sproduct.html
|   |-- style.css
|   `-- script.js
|-- backend/
|   |-- server.js
|   |-- db-init.js
|   |-- package.json
|   `-- package-lock.json
|-- package.json (deployment command wrapper)
|-- .gitignore
|-- render.yaml
`-- README.md
```

The generated SQLite database is stored at `backend/database.db` by default and is ignored by Git. The root `package.json` forwards Render-compatible build and start commands to the backend.

## Local setup

```bash
git clone <repository-url>
cd darksidee-website/backend
npm install
npm run init-db
npm start
```

Open `http://localhost:3000` in a browser. Set `PORT`, `DB_PATH`, and `JWT_SECRET` through environment variables when needed. In production, always provide a secure `JWT_SECRET`.

## Available scripts

- `npm start` starts the Express server.
- `npm run dev` starts the server with nodemon.
- `npm run init-db` creates and seeds the SQLite database.