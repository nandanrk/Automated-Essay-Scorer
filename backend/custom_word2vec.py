import numpy as np
import pickle
from collections import defaultdict, Counter
import random

class CustomWord2Vec:
    def __init__(self, vector_size=100, window=5, min_count=1, epochs=10, learning_rate=0.025):
        self.vector_size = vector_size
        self.window = window
        self.min_count = min_count
        self.epochs = epochs
        self.learning_rate = learning_rate
        self.word_vectors = {}
        self.vocab = {}
        self.vocab_size = 0
        
    def build_vocab(self, sentences):
        """Build vocabulary from sentences"""
        word_counts = Counter()
        for sentence in sentences:
            for word in sentence:
                word_counts[word] += 1
        
        # Filter words by min_count
        self.vocab = {word: count for word, count in word_counts.items() 
                     if count >= self.min_count}
        self.vocab_size = len(self.vocab)
        
        # Initialize word vectors randomly
        self.word_vectors = {}
        for word in self.vocab:
            self.word_vectors[word] = np.random.uniform(-0.25, 0.25, self.vector_size)
    
    def get_context_words(self, sentence, target_idx):
        """Get context words for a target word"""
        context = []
        start = max(0, target_idx - self.window)
        end = min(len(sentence), target_idx + self.window + 1)
        
        for i in range(start, end):
            if i != target_idx and sentence[i] in self.vocab:
                context.append(sentence[i])
        return context
    
    def train_pair(self, target_word, context_word):
        """Train on a single word pair using simplified skip-gram"""
        if target_word not in self.word_vectors or context_word not in self.word_vectors:
            return
            
        # Get vectors
        target_vec = self.word_vectors[target_word]
        context_vec = self.word_vectors[context_word]
        
        # Compute dot product and sigmoid
        dot_product = np.dot(target_vec, context_vec)
        sigmoid = 1 / (1 + np.exp(-dot_product))
        
        # Gradient computation (simplified)
        gradient = self.learning_rate * (1 - sigmoid)
        
        # Update vectors
        self.word_vectors[target_word] += gradient * context_vec
        self.word_vectors[context_word] += gradient * target_vec
    
    def fit(self, sentences):
        """Train the Word2Vec model"""
        print(f"Building vocabulary from {len(sentences)} sentences...")
        self.build_vocab(sentences)
        print(f"Vocabulary size: {self.vocab_size}")
        
        if self.vocab_size == 0:
            print("Warning: Empty vocabulary!")
            return
        
        print(f"Training for {self.epochs} epochs...")
        for epoch in range(self.epochs):
            total_pairs = 0
            for sentence in sentences:
                for target_idx, target_word in enumerate(sentence):
                    if target_word in self.vocab:
                        context_words = self.get_context_words(sentence, target_idx)
                        for context_word in context_words:
                            self.train_pair(target_word, context_word)
                            total_pairs += 1
            
            if (epoch + 1) % 2 == 0:
                print(f"Epoch {epoch + 1}/{self.epochs} completed. Trained on {total_pairs} word pairs.")
        
        print("Training completed!")
    
    def get_vector(self, word):
        """Get vector for a word"""
        if word in self.word_vectors:
            return self.word_vectors[word].copy()
        else:
            # Return zero vector for unknown words
            return np.zeros(self.vector_size)
    
    def save(self, filepath):
        """Save the model to file"""
        model_data = {
            'vector_size': self.vector_size,
            'window': self.window,
            'min_count': self.min_count,
            'epochs': self.epochs,
            'learning_rate': self.learning_rate,
            'word_vectors': self.word_vectors,
            'vocab': self.vocab,
            'vocab_size': self.vocab_size
        }
        
        with open(filepath, 'wb') as f:
            pickle.dump(model_data, f)
        print(f"Model saved to {filepath}")
    
    def load(self, filepath):
        """Load the model from file"""
        with open(filepath, 'rb') as f:
            model_data = pickle.load(f)
        
        # Handle different model formats gracefully
        self.vector_size = model_data.get('vector_size', 100)
        self.window = model_data.get('window', 5)
        self.min_count = model_data.get('min_count', 1)
        self.epochs = model_data.get('epochs', 10)
        self.learning_rate = model_data.get('learning_rate', 0.025)
        self.word_vectors = model_data.get('word_vectors', {})
        self.vocab = model_data.get('vocab', {})
        self.vocab_size = model_data.get('vocab_size', len(self.word_vectors))
        
        # If vocab_size is not set, calculate it from word_vectors
        if self.vocab_size == 0 and self.word_vectors:
            self.vocab_size = len(self.word_vectors)
        
        print(f"Model loaded from {filepath}")
        print(f"Vocabulary size: {self.vocab_size}")
    
    def most_similar(self, word, topn=10):
        """Find most similar words (basic implementation)"""
        if word not in self.word_vectors:
            return []
        
        word_vec = self.word_vectors[word]
        similarities = []
        
        for other_word, other_vec in self.word_vectors.items():
            if other_word != word:
                # Cosine similarity
                dot_product = np.dot(word_vec, other_vec)
                norm_product = np.linalg.norm(word_vec) * np.linalg.norm(other_vec)
                if norm_product > 0:
                    similarity = dot_product / norm_product
                    similarities.append((other_word, similarity))
        
        # Sort by similarity and return top n
        similarities.sort(key=lambda x: x[1], reverse=True)
        return similarities[:topn]
