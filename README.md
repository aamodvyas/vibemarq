# VibeMarq

The App Store for vibe-coded apps. This repository holds the public marketing site, browse showcase, revenue calculator, and persistent submission forms.

## Run locally

```bash
npm install
npm start
```

The site listens on [http://127.0.0.1:4173](http://127.0.0.1:4173).

Submissions are stored in `data/vibemarq.db` (SQLite). The file is created on first start and survives process restarts.

## API

- `GET /api/health` — storage check and submission counts
- `POST /api/submit` — `kind` is `app`, `sponsor`, or `waitlist`

## Accuracy

Browse cards are labeled **Launch Showcase / Example Listings**. They are not live third-party products. Industry figures on the page link to their sources.

## Contact

- Instagram: [@vibemarq](https://instagram.com/vibemarq)
- Email: [teamvibemarq@mail.grokbot.com](mailto:teamvibemarq@mail.grokbot.com)
