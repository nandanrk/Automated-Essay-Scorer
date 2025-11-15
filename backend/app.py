from flask import Flask, request, jsonify
from flask_cors import CORS  # pyright: ignore[reportMissingModuleSource]
import joblib
import numpy as np
from preprocess import EssayPreprocessor
import os

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Initialize preprocessor
preprocessor = EssayPreprocessor()

# Load the trained model and Word2Vec model
model_path = os.path.join(os.path.dirname(__file__), 'model.pkl')
word2vec_path = os.path.join(os.path.dirname(__file__), 'word2vec.model')

try:
    # Load XGBoost model
    model = joblib.load(model_path)
    print("XGBoost model loaded successfully")
    
    # Load Word2Vec model
    preprocessor.load_word2vec_model(word2vec_path)
    print("Word2Vec model loaded successfully")
    
except FileNotFoundError as e:
    print(f"Model files not found: {e}")
    print("Please run the training script first to generate model.pkl and word2vec.model")
    model = None
    preprocessor.word2vec_model = None

@app.route('/predict', methods=['POST'])
def predict():
    """
    Predict essay score endpoint
    """
    try:
        # Check if models are loaded
        if model is None or preprocessor.word2vec_model is None:
            return jsonify({
                'error': 'Models not loaded. Please ensure model.pkl and word2vec.model exist.'
            }), 500
        
        # Get essay from request
        data = request.get_json()
        if not data or 'essay' not in data:
            return jsonify({'error': 'No essay provided'}), 400
        
        essay = data['essay']
        if not essay or not essay.strip():
            return jsonify({'error': 'Empty essay provided'}), 400
        
        # Convert essay to vector with metadata
        essay_vector, metadata = preprocessor.essay_to_vector(essay, return_metadata=True)
        
        # Make prediction
        score = model.predict([essay_vector])[0]
        
        # Ensure score is within reasonable bounds (0-10)
        score = max(0, min(10, score))
        
        # Prepare response with coverage information
        response_data = {
            'score': float(score),
            'coverage': metadata['coverage'],
            'vocabulary_stats': {
                'total_tokens': metadata['total_tokens'],
                'found_tokens': metadata['found_tokens'],
                'missing_tokens': metadata['missing_tokens']
            }
        }
        
        # Add warning if coverage is low
        if metadata['coverage'] < 50:
            response_data['warning'] = f"Low vocabulary coverage ({metadata['coverage']}%). Score may be less reliable."
        
        return jsonify(response_data)
        
    except Exception as e:
        return jsonify({'error': f'Prediction failed: {str(e)}'}), 500

@app.route('/health', methods=['GET'])
def health_check():
    """
    Health check endpoint
    """
    return jsonify({
        'status': 'healthy',
        'model_loaded': model is not None,
        'word2vec_loaded': preprocessor.word2vec_model is not None
    })

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)

