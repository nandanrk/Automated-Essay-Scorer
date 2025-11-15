# Automatic Essay Scorer

**Developer:** Nandan R K

An end-to-end demo that scores essays using averaged Word2Vec embeddings and an XGBoost regressor. It includes a Flask backend API and a React frontend with a modern UI, dark mode, heuristic POS analysis, and exportable results.

## Features

- AI scoring with a clear, simple pipeline (preprocess → embed → regress)
- Real-time predictions via REST API
- Modern UI with progress indicator, grammar heuristic panel, history, and export
- Self-contained training script that produces `model.pkl` and `word2vec.model`

## Project Structure

```
AutomaticEssayScorer/
├── backend/
│   ├── app.py                 # Flask API server
│   ├── preprocess.py          # Text preprocessing + essay → vector
│   ├── train_custom.py        # Training script (Word2Vec + XGBoost)
│   ├── custom_word2vec.py     # Minimal Word2Vec implementation
│   ├── model.pkl              # Trained XGBoost model (generated)
│   ├── word2vec.model         # Trained Word2Vec model (generated)
│   └── requirements.txt       # Python dependencies
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js
│   │   ├── index.js
│   │   └── styles.css
│   └── package.json
├── data/
│   └── asap_dataset.csv       # ASAP-style dataset (optional training input)
└── README.md                  # This file
```

## Prerequisites

- Python 3.8+
- Node.js 14+ (Node 18 works with CRA 5)
- npm (or yarn)

## Quick Start

### 1) Backend setup
```bash
cd AutomaticEssayScorer/backend
python -m venv venv
# Windows
venv\Scripts\activate
# macOS/Linux
# source venv/bin/activate
pip install -r requirements.txt
python train_custom.py   # generates model.pkl and word2vec.model
python app.py            # runs at http://localhost:5000
```

### 2) Frontend setup
```bash
cd AutomaticEssayScorer/frontend
npm install
npm start                # opens http://localhost:3000
```

Open the app at `http://localhost:3000`, type/paste an essay, and click “Score Essay”.

## API

- POST `/predict`
  - Request: `{ "essay": "<string>" }`
  - Response: `{ "score": <number> }`
  - Errors: 400 (missing/empty essay), 500 (models not loaded or runtime error)

- GET `/health`
  - Response: `{ "status": "healthy", "model_loaded": <bool>, "word2vec_loaded": <bool> }`

## Methodology

1. Preprocessing (NLTK): lowercase, strip non-letters, tokenize, remove stopwords, filter tiny tokens.
2. Embeddings (custom Word2Vec): simple skip-gram–like learning, 100-dim vectors; essay vector = mean of token vectors present in vocab.
3. Regression (XGBoost): predicts a continuous score; backend clamps prediction to [0, 10].

## Training and Evaluation

Run once to produce artifacts:
```bash
cd AutomaticEssayScorer/backend
python train_custom.py
```
The script currently trains on a small synthetic dataset embedded in the script to ensure quick demos. It prints MSE and R² on a 20% holdout split and saves `model.pkl` (XGBoost) and `word2vec.model` (embeddings) in the backend folder.

Using `data/asap_dataset.csv` (optional):
- The repository includes `data/asap_dataset.csv`. You can extend `train_custom.py` to read that CSV (expecting at least `essay` and `score` columns) instead of the synthetic samples. Scores should be normalized to 0–10 if needed.

Notes:
- The custom Word2Vec initializes randomly and has no fixed seed; results vary per run.
- For improved embedding quality and stability, consider switching to `gensim.models.Word2Vec` and setting a seed.

## Frontend Configuration

- The frontend calls `http://localhost:5000/predict` directly from `src/App.js`.
- For different environments, you may refactor to use an environment variable (e.g., `REACT_APP_API_URL`) and read it in the axios call.

## Troubleshooting

- Models not found
  - Run `python train_custom.py` to generate `model.pkl` and `word2vec.model`.
  - Ensure the backend process has read access to these files.

- CORS blocked / Network error in browser
  - Ensure the backend is running on `http://localhost:5000`.
  - `Flask-CORS` is enabled for development. For production, restrict origins in `app.py`.

- NLTK data missing
  - The code attempts to download `punkt` and `stopwords` on first run.
  - If needed, open a Python REPL and run:
    ```python
    import nltk
    nltk.download('punkt')
    nltk.download('stopwords')
    ```

- Port conflicts
  - Change ports or stop conflicting processes; CRA uses 3000 and Flask uses 5000.

## Limitations

- Custom Word2Vec is intentionally simple; embedding quality is lower than established libraries.
- No deterministic seeding in training; metrics vary across runs.
- Heuristic POS analysis in the UI is approximate and for illustration only.
- Frontend currently hardcodes the API URL.

## Future Work

- Replace custom Word2Vec with `gensim` or pretrained embeddings (GloVe/fastText).
- Train on `data/asap_dataset.csv` with proper normalization and cross-validation.
- Add deterministic seeds and hyperparameter search for XGBoost.
- Move API base URL to an environment variable in the frontend.
- Add unit tests (preprocessing, vectorization) and API integration tests.
- Containerize and add deployment scripts and monitoring.

## Tech Stack

- Backend: Flask, Flask-CORS, NLTK, NumPy, scikit-learn, XGBoost, joblib
- Frontend: React, react-scripts, axios, chart.js, react-chartjs-2

## License

This project is for educational and research purposes.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request
