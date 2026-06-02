# 🇬🇧 English Practice App — A2–B1

Aplicație pentru exersarea limbii engleze prin conversație cu un tutor AI.

## Funcționalități
- 💬 Conversații libere pe 6 subiecte (sau subiect liber)
- ✏️ Corecții gramaticale automate cu explicații în română
- 📖 Vocabular salvat automat din fiecare conversație
- 🃏 Quiz flashcards pentru recapitularea vocabularului
- 💾 Datele se salvează în localStorage (rămân după refresh)

---

## Deploy pe Vercel (recomandat — GRATUIT)

### Varianta 1: Upload direct (fără cont GitHub)

1. Mergi pe [vercel.com](https://vercel.com) și creează un cont gratuit
2. Click **"Add New Project"** → **"Browse"** → selectează folderul `english-app`
3. Vercel detectează automat că e un proiect Vite
4. Click **Deploy** — în ~1 minut ai un link public!

### Varianta 2: Prin GitHub (recomandat pentru update-uri)

1. Creează un repo pe [github.com](https://github.com) și uploadează fișierele
2. Pe [vercel.com](https://vercel.com): **"Add New Project"** → importă repo-ul din GitHub
3. Click **Deploy**
4. La fiecare `git push`, Vercel face deploy automat!

---

## Rulare locală (opțional)

```bash
npm install
npm run dev
```

Apoi deschide http://localhost:5173

---

## Notă importantă

Aplicația folosește API-ul Anthropic (Claude) direct din browser.
Cheia API este gestionată automat de interfața claude.ai când rulezi din Artifact.

**Pentru deploy public**, va trebui să adaugi propria cheie API Anthropic.
Creează un fișier `.env` în folderul principal:

```
VITE_ANTHROPIC_API_KEY=sk-ant-...
```

Și în `src/App.jsx`, la fetch, adaugă header-ul:
```js
"x-api-key": import.meta.env.VITE_ANTHROPIC_API_KEY,
"anthropic-version": "2023-06-01",
"anthropic-dangerous-direct-browser-access": "true",
```
