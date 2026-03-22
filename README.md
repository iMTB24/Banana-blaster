# Banana Blaster

Statische browsergame met Three.js. Deze site is direct geschikt voor GitHub Pages.

## Publiceren op GitHub Pages

1. Maak een nieuwe repository op GitHub.
2. Zet deze projectbestanden in die repository.
3. Push naar je `main` branch.
4. Open op GitHub: `Settings` -> `Pages`.
5. Kies:
   `Source`: `Deploy from a branch`
6. Kies:
   `Branch`: `main`
   `Folder`: `/ (root)`
7. Wacht ongeveer 1 minuut.
8. Open je publieke URL:
   `https://<jouw-gebruikersnaam>.github.io/<repo-naam>/`

## Bestanden die online moeten staan

- `index.html`
- `style.css`
- `main.js`
- `assets/`
- `vendor/`

## Lokaal testen

```bash
python3 -m http.server 8000
```

Open daarna:

```text
http://localhost:8000
```

## Git-commando's

Als je nog geen git repository hebt:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<jouw-gebruikersnaam>/<repo-naam>.git
git push -u origin main
```
