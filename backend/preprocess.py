import re
import nltk
import numpy as np
from custom_word2vec import CustomWord2Vec
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize

# Download required NLTK data
try:
    nltk.data.find('tokenizers/punkt')
except LookupError:
    nltk.download('punkt')

try:
    nltk.data.find('corpora/stopwords')
except LookupError:
    nltk.download('stopwords')

class EssayPreprocessor:
    def __init__(self):
        self.stop_words = set(stopwords.words('english'))
        self.word2vec_model = None
    
    def preprocess_text(self, text):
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
        tokens = [word for word in tokens if word not in self.stop_words]
        
        # Remove empty strings and single characters
        tokens = [word for word in tokens if len(word) > 1]
        
        return tokens
    
    def load_word2vec_model(self, model_path):
        """
        Load pre-trained Word2Vec model
        """
        self.word2vec_model = CustomWord2Vec()
        self.word2vec_model.load(model_path)
        return self.word2vec_model
    
    def essay_to_vector(self, essay_text, return_metadata=False):
        """
        Convert essay text to vector using Word2Vec embeddings
        
        Args:
            essay_text: The essay text to convert
            return_metadata: If True, also return coverage and metadata
        
        Returns:
            If return_metadata=False: essay_vector (numpy array)
            If return_metadata=True: (essay_vector, metadata_dict)
        """
        if self.word2vec_model is None:
            raise ValueError("Word2Vec model not loaded. Call load_word2vec_model first.")
        
        # Preprocess the essay
        tokens = self.preprocess_text(essay_text)
        
        if not tokens:
            # Return zero vector if no valid tokens
            if return_metadata:
                return np.zeros(self.word2vec_model.vector_size), {
                    'coverage': 0.0,
                    'total_tokens': 0,
                    'found_tokens': 0,
                    'missing_tokens': 0
                }
            return np.zeros(self.word2vec_model.vector_size)
        
        # Get vectors for all words in the essay
        vectors = []
        found_tokens = 0
        
        for token in tokens:
            if token in self.word2vec_model.word_vectors:
                found_tokens += 1
                vectors.append(self.word2vec_model.word_vectors[token])
        
        if not vectors:
            # Return zero vector if no words found in vocabulary
            if return_metadata:
                return np.zeros(self.word2vec_model.vector_size), {
                    'coverage': 0.0,
                    'total_tokens': len(tokens),
                    'found_tokens': 0,
                    'missing_tokens': len(tokens)
                }
            return np.zeros(self.word2vec_model.vector_size)
        
        # Average the vectors to get essay representation
        essay_vector = np.mean(vectors, axis=0)
        
        if return_metadata:
            coverage = (found_tokens / len(tokens)) * 100 if tokens else 0.0
            metadata = {
                'coverage': round(coverage, 1),
                'total_tokens': len(tokens),
                'found_tokens': found_tokens,
                'missing_tokens': len(tokens) - found_tokens
            }
            return essay_vector, metadata
        
        return essay_vector
