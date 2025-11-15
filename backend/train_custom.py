import pandas as pd
import numpy as np
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
import joblib
import os
import re
import nltk
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize
from custom_word2vec import CustomWord2Vec

# Download required NLTK data
try:
    nltk.data.find('tokenizers/punkt')
except LookupError:
    nltk.download('punkt')

try:
    nltk.data.find('corpora/stopwords')
except LookupError:
    nltk.download('stopwords')

def preprocess_text(text):
    """
    Preprocess essay text: lowercase, remove punctuation, remove stopwords
    """
    # Convert to lowercase
    text = text.lower()
    
    # Remove punctuation and special characters, keep only letters and spaces
    text = re.sub(r'[^a-zA-Z\s]', '', text)
    
    # Tokenize the text
    tokens = word_tokenize(text)
    
    # Remove stopwords
    stop_words = set(stopwords.words('english'))
    tokens = [word for word in tokens if word not in stop_words]
    
    # Remove empty strings and single characters
    tokens = [word for word in tokens if len(word) > 1]
    
    return tokens

def load_dataset_from_csv():
    """
    Load dataset from CSV file
    """
    csv_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'asap_dataset.csv')
    
    if not os.path.exists(csv_path):
        raise FileNotFoundError(f"Dataset file not found: {csv_path}")
    
    print(f"Loading dataset from: {csv_path}")
    df = pd.read_csv(csv_path)
    
    # Clean the data
    df = df.dropna()  # Remove rows with missing values
    df = df[df['essay'].str.strip() != '']  # Remove empty essays
    df = df[df['score'] >= 0]  # Ensure scores are non-negative
    
    print(f"Loaded {len(df)} essays from CSV")
    print(f"Score range: {df['score'].min():.1f} - {df['score'].max():.1f}")
    
    return df

def train_word2vec_model(essays, model_path):
    """
    Train custom Word2Vec model on essay texts
    """
    print("Preprocessing essays...")
    processed_essays = [preprocess_text(essay) for essay in essays]
    
    # Train custom Word2Vec model
    model = CustomWord2Vec(
        vector_size=100,
        window=5,
        min_count=1,
        epochs=20
    )
    
    model.fit(processed_essays)
    
    # Save the model
    model.save(model_path)
    print(f"Custom Word2Vec model saved to {model_path}")
    
    return model

def train_xgboost_model(essays, scores, word2vec_model, model_path):
    """
    Train XGBoost model on Word2Vec vectors
    """
    print("Converting essays to vectors...")
    
    # Convert essays to vectors
    essay_vectors = []
    for essay in essays:
        tokens = preprocess_text(essay)
        if not tokens:
            # Return zero vector if no valid tokens
            essay_vector = np.zeros(100)
        else:
            # Get vectors for all words in the essay
            vectors = []
            for token in tokens:
                vector = word2vec_model.get_vector(token)
                vectors.append(vector)
            
            if not vectors:
                # Return zero vector if no words found in vocabulary
                essay_vector = np.zeros(100)
            else:
                # Average the vectors to get essay representation
                essay_vector = np.mean(vectors, axis=0)
        
        essay_vectors.append(essay_vector)
    
    X = np.array(essay_vectors)
    y = np.array(scores)
    
    # Split data for training and testing
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    
    # Train XGBoost model
    print("Training XGBoost model...")
    model = xgb.XGBRegressor(
        n_estimators=100,
        max_depth=6,
        learning_rate=0.1,
        random_state=42
    )
    
    model.fit(X_train, y_train)
    
    # Evaluate model
    y_pred = model.predict(X_test)
    mse = mean_squared_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    
    print(f"Model Performance:")
    print(f"Mean Squared Error: {mse:.4f}")
    print(f"R² Score: {r2:.4f}")
    
    # Save the model
    joblib.dump(model, model_path)
    print(f"XGBoost model saved to {model_path}")
    
    return model

def main():
    """
    Main training function
    """
    print("Loading dataset from CSV...")
    df = load_dataset_from_csv()
    print(f"Loaded {len(df)} essays from CSV")
    
    print("Training custom Word2Vec model...")
    word2vec_path = 'word2vec.model'
    word2vec_model = train_word2vec_model(df['essay'].tolist(), word2vec_path)
    
    print("Training XGBoost model...")
    model_path = 'model.pkl'
    xgb_model = train_xgboost_model(
        df['essay'].tolist(), 
        df['score'].tolist(), 
        word2vec_model, 
        model_path
    )
    
    print("Training completed successfully!")
    print("Models saved:")
    print(f"- Custom Word2Vec: {word2vec_path}")
    print(f"- XGBoost: {model_path}")

if __name__ == "__main__":
    main()
