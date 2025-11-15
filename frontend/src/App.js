import React, { useState, useMemo, useEffect } from 'react';
import { Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);
import axios from 'axios';

function App() {
  const [essay, setEssay] = useState('');
  const [score, setScore] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [essayHistory, setEssayHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [showPOSAnalysis, setShowPOSAnalysis] = useState(false);
  const [posViewMode, setPosViewMode] = useState('overview'); // 'overview' or 'analysis'
  const [selectedPOS, setSelectedPOS] = useState(null);
  const [posWords, setPosWords] = useState({});

  // Load saved data on component mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('essayHistory');
    const savedDarkMode = localStorage.getItem('darkMode');
    
    if (savedHistory) {
      setEssayHistory(JSON.parse(savedHistory));
    }
    if (savedDarkMode) {
      setDarkMode(JSON.parse(savedDarkMode));
    }
  }, []);

  // Save data to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('essayHistory', JSON.stringify(essayHistory));
  }, [essayHistory]);

  useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
  }, [darkMode]);

  // Calculate essay statistics
  const essayStats = useMemo(() => {
    if (!essay.trim()) return { words: 0, characters: 0, sentences: 0, paragraphs: 0 };
    
    const words = essay.trim().split(/\s+/).filter(word => word.length > 0).length;
    const characters = essay.length;
    const sentences = essay.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
    const paragraphs = essay.split(/\n\s*\n/).filter(p => p.trim().length > 0).length;
    
    return { words, characters, sentences, paragraphs };
  }, [essay]);

  // Calculate parts of speech analysis using pattern matching
  const posAnalysis = useMemo(() => {
    if (!essay.trim()) {
      return {
        nouns: 0, verbs: 0, adjectives: 0, adverbs: 0,
        pronouns: 0, prepositions: 0, conjunctions: 0, articles: 0,
        interjections: 0, determiners: 0
      };
    }

    try {
      const words = essay.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(word => word.length > 0);
      
      // COMPREHENSIVE word lists - Apply in priority order to avoid misclassification
      
      // 1. ARTICLES (3 words)
      const articles = ['a', 'an', 'the'];
      
      // 2. PRONOUNS (expanded list)
      const pronouns = [
        // Personal pronouns
        'i', 'you', 'he', 'she', 'it', 'we', 'they',
        'me', 'him', 'her', 'us', 'them',
        // Possessive pronouns
        'my', 'your', 'his', 'her', 'hers', 'its', 'our', 'ours', 'their', 'theirs',
        'mine', 'yours',
        // Reflexive pronouns
        'myself', 'yourself', 'himself', 'herself', 'itself',
        'ourselves', 'yourselves', 'themselves',
        // Demonstrative pronouns
        'this', 'that', 'these', 'those',
        // Relative pronouns
        'who', 'whom', 'whose', 'which', 'that',
        // Interrogative pronouns
        'what', 'who', 'whom', 'whose', 'which',
        // Indefinite pronouns
        'anybody', 'anyone', 'anything', 'everybody', 'everyone', 'everything',
        'nobody', 'none', 'nothing', 'somebody', 'someone', 'something',
        'one', 'ones', 'other', 'others', 'another',
        'all', 'both', 'few', 'many', 'several', 'some', 'any',
        'each', 'either', 'neither', 'none'
      ];
      
      // 3. PREPOSITIONS (comprehensive list)
      const prepositions = [
        'about', 'above', 'across', 'after', 'against', 'along', 'alongside',
        'amid', 'among', 'around', 'as', 'at',
        'before', 'behind', 'below', 'beneath', 'beside', 'besides', 'between', 'beyond', 'by',
        'concerning',
        'despite', 'down', 'during',
        'except',
        'for', 'from',
        'in', 'inside', 'into',
        'like',
        'near',
        'of', 'off', 'on', 'onto', 'opposite', 'out', 'outside', 'over',
        'past',
        'regarding', 'round',
        'since',
        'than', 'through', 'throughout', 'till', 'to', 'toward', 'towards',
        'under', 'underneath', 'unlike', 'until', 'up', 'upon',
        'via',
        'with', 'within', 'without'
      ];
      
      // 4. CONJUNCTIONS (coordinating, subordinating, correlative)
      const conjunctions = [
        // Coordinating
        'and', 'but', 'or', 'nor', 'for', 'yet', 'so',
        // Subordinating
        'after', 'although', 'as', 'because', 'before', 'even', 'if', 'once',
        'since', 'than', 'that', 'though', 'till', 'unless', 'until', 'when',
        'whenever', 'where', 'wherever', 'whether', 'while', 'whereas',
        // Correlative pairs
        'either', 'neither', 'both',
        // Additional
        'however', 'therefore', 'moreover', 'furthermore', 'nevertheless',
        'meanwhile', 'consequently', 'thus', 'hence'
      ];
      
      // 5. INTERJECTIONS
      const interjections = [
        'oh', 'ah', 'wow', 'oops', 'ouch', 'ow',
        'hey', 'hi', 'hello', 'goodbye', 'bye',
        'yes', 'yeah', 'yep', 'no', 'nope', 'nah',
        'well', 'indeed', 'surely', 'certainly',
        'absolutely', 'definitely', 'probably', 'maybe', 'perhaps',
        'alas', 'hurray', 'hooray', 'bravo', 'yay',
        'ugh', 'hmm', 'huh', 'whoa', 'gosh'
      ];
      
      // 6. DETERMINERS (excluding articles which are separate)
      const determiners = [
        'this', 'that', 'these', 'those',
        'some', 'any', 'many', 'much', 'few', 'little', 'several',
        'all', 'both', 'each', 'every', 'other', 'another',
        'such', 'what', 'which', 'whose',
        'no', 'neither', 'either'
      ];
      
      // 7. AUXILIARY and MODAL VERBS (check before main verbs)
      const auxiliaryVerbs = [
        'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
        'have', 'has', 'had', 'having',
        'do', 'does', 'did', 'doing',
        'will', 'would', 'shall', 'should',
        'can', 'could', 'may', 'might', 'must',
        'ought', 'need', 'dare'
      ];
      
      // 8. COMMON VERBS (base forms and irregular)
      const commonVerbs = [
        'go', 'goes', 'went', 'gone', 'going',
        'get', 'gets', 'got', 'gotten', 'getting',
        'make', 'makes', 'made', 'making',
        'take', 'takes', 'took', 'taken', 'taking',
        'come', 'comes', 'came', 'coming',
        'see', 'sees', 'saw', 'seen', 'seeing',
        'know', 'knows', 'knew', 'known', 'knowing',
        'think', 'thinks', 'thought', 'thinking',
        'say', 'says', 'said', 'saying',
        'tell', 'tells', 'told', 'telling',
        'become', 'becomes', 'became', 'becoming',
        'leave', 'leaves', 'left', 'leaving',
        'find', 'finds', 'found', 'finding',
        'give', 'gives', 'gave', 'given', 'giving',
        'use', 'uses', 'used', 'using',
        'feel', 'feels', 'felt', 'feeling',
        'seem', 'seems', 'seemed', 'seeming',
        'ask', 'asks', 'asked', 'asking',
        'work', 'works', 'worked', 'working',
        'call', 'calls', 'called', 'calling',
        'try', 'tries', 'tried', 'trying',
        'need', 'needs', 'needed', 'needing',
        'want', 'wants', 'wanted', 'wanting',
        'put', 'puts', 'putting',
        'mean', 'means', 'meant', 'meaning',
        'keep', 'keeps', 'kept', 'keeping',
        'let', 'lets', 'letting',
        'begin', 'begins', 'began', 'begun', 'beginning',
        'show', 'shows', 'showed', 'shown', 'showing',
        'hear', 'hears', 'heard', 'hearing',
        'play', 'plays', 'played', 'playing',
        'run', 'runs', 'ran', 'running',
        'move', 'moves', 'moved', 'moving',
        'live', 'lives', 'lived', 'living',
        'believe', 'believes', 'believed', 'believing',
        'bring', 'brings', 'brought', 'bringing',
        'happen', 'happens', 'happened', 'happening',
        'write', 'writes', 'wrote', 'written', 'writing',
        'sit', 'sits', 'sat', 'sitting',
        'stand', 'stands', 'stood', 'standing',
        'lose', 'loses', 'lost', 'losing',
        'pay', 'pays', 'paid', 'paying',
        'meet', 'meets', 'met', 'meeting',
        'include', 'includes', 'included', 'including',
        'continue', 'continues', 'continued', 'continuing',
        'set', 'sets', 'setting',
        'learn', 'learns', 'learned', 'learnt', 'learning',
        'change', 'changes', 'changed', 'changing',
        'lead', 'leads', 'led', 'leading',
        'understand', 'understands', 'understood', 'understanding',
        'watch', 'watches', 'watched', 'watching',
        'follow', 'follows', 'followed', 'following',
        'stop', 'stops', 'stopped', 'stopping',
        'create', 'creates', 'created', 'creating',
        'speak', 'speaks', 'spoke', 'spoken', 'speaking',
        'read', 'reads', 'reading',
        'spend', 'spends', 'spent', 'spending',
        'grow', 'grows', 'grew', 'grown', 'growing',
        'open', 'opens', 'opened', 'opening',
        'walk', 'walks', 'walked', 'walking',
        'win', 'wins', 'won', 'winning',
        'teach', 'teaches', 'taught', 'teaching',
        'offer', 'offers', 'offered', 'offering',
        'remember', 'remembers', 'remembered', 'remembering',
        'consider', 'considers', 'considered', 'considering',
        'appear', 'appears', 'appeared', 'appearing',
        'buy', 'buys', 'bought', 'buying',
        'serve', 'serves', 'served', 'serving',
        'die', 'dies', 'died', 'dying',
        'send', 'sends', 'sent', 'sending',
        'build', 'builds', 'built', 'building',
        'stay', 'stays', 'stayed', 'staying',
        'fall', 'falls', 'fell', 'fallen', 'falling',
        'cut', 'cuts', 'cutting',
        'reach', 'reaches', 'reached', 'reaching',
        'kill', 'kills', 'killed', 'killing',
        'raise', 'raises', 'raised', 'raising',
        'pass', 'passes', 'passed', 'passing',
        'sell', 'sells', 'sold', 'selling',
        'decide', 'decides', 'decided', 'deciding',
        'return', 'returns', 'returned', 'returning',
        'explain', 'explains', 'explained', 'explaining',
        'hope', 'hopes', 'hoped', 'hoping',
        'develop', 'develops', 'developed', 'developing',
        'carry', 'carries', 'carried', 'carrying',
        'break', 'breaks', 'broke', 'broken', 'breaking',
        'receive', 'receives', 'received', 'receiving',
        'agree', 'agrees', 'agreed', 'agreeing',
        'support', 'supports', 'supported', 'supporting',
        'hit', 'hits', 'hitting',
        'produce', 'produces', 'produced', 'producing',
        'eat', 'eats', 'ate', 'eaten', 'eating',
        'cover', 'covers', 'covered', 'covering',
        'catch', 'catches', 'caught', 'catching',
        'draw', 'draws', 'drew', 'drawn', 'drawing'
      ];
      
      // 9. COMMON ADVERBS (frequency, manner, degree, time)
      const commonAdverbs = [
        // Frequency
        'always', 'never', 'often', 'sometimes', 'rarely', 'seldom', 'usually',
        'frequently', 'occasionally', 'constantly', 'continually',
        // Manner
        'quickly', 'slowly', 'carefully', 'easily', 'badly', 'well',
        // Degree
        'very', 'quite', 'rather', 'really', 'too', 'so', 'enough',
        'much', 'more', 'most', 'less', 'least',
        'almost', 'nearly', 'hardly', 'barely', 'scarcely',
        'completely', 'totally', 'entirely', 'fully', 'absolutely',
        'definitely', 'certainly', 'surely', 'probably', 'possibly',
        'maybe', 'perhaps',
        // Time
        'now', 'then', 'today', 'yesterday', 'tomorrow',
        'soon', 'later', 'early', 'already', 'still', 'yet',
        // Place
        'here', 'there', 'everywhere', 'nowhere', 'somewhere', 'anywhere',
        'above', 'below', 'inside', 'outside', 'upstairs', 'downstairs',
        // Other
        'just', 'only', 'even', 'also', 'too', 'either', 'neither'
      ];
      
      // 10. COMMON ADJECTIVES
      const commonAdjectives = [
        'good', 'better', 'best', 'bad', 'worse', 'worst',
        'big', 'bigger', 'biggest', 'small', 'smaller', 'smallest',
        'large', 'larger', 'largest', 'little', 'less', 'least',
        'new', 'newer', 'newest', 'old', 'older', 'oldest',
        'young', 'younger', 'youngest',
        'great', 'greater', 'greatest',
        'high', 'higher', 'highest', 'low', 'lower', 'lowest',
        'long', 'longer', 'longest', 'short', 'shorter', 'shortest',
        'hot', 'hotter', 'hottest', 'cold', 'colder', 'coldest',
        'happy', 'happier', 'happiest', 'sad', 'sadder', 'saddest',
        'easy', 'easier', 'easiest', 'hard', 'harder', 'hardest',
        'fast', 'faster', 'fastest', 'slow', 'slower', 'slowest',
        'strong', 'stronger', 'strongest', 'weak', 'weaker', 'weakest',
        'early', 'earlier', 'earliest', 'late', 'later', 'latest',
        'important', 'different', 'possible', 'sure', 'free',
        'right', 'wrong', 'true', 'false', 'real', 'clear',
        'whole', 'full', 'empty', 'open', 'close', 'common',
        'special', 'general', 'particular', 'main', 'central',
        'recent', 'current', 'modern', 'ancient', 'future', 'past',
        'beautiful', 'ugly', 'pretty', 'nice', 'lovely',
        'excellent', 'perfect', 'wonderful', 'terrible', 'awful',
        'amazing', 'interesting', 'boring', 'exciting', 'surprising',
        'difficult', 'simple', 'complex', 'complicated',
        'safe', 'dangerous', 'harmful', 'useful', 'useless',
        'rich', 'poor', 'expensive', 'cheap',
        'clean', 'dirty', 'fresh', 'dry', 'wet',
        'bright', 'dark', 'light', 'heavy',
        'quiet', 'loud', 'noisy', 'silent',
        'busy', 'lazy', 'active', 'tired',
        'healthy', 'sick', 'ill',
        'natural', 'artificial', 'normal', 'strange', 'unusual',
        'similar', 'different', 'same', 'other',
        'first', 'second', 'third', 'last', 'next', 'previous',
        'single', 'double', 'multiple'
      ];
      
      // Morphological patterns
      const verbEndings = ['ing', 'ed', 'en', 'ize', 'ise', 'ify', 'ate', 'ify'];
      const nounEndings = ['tion', 'sion', 'ness', 'ment', 'ity', 'ty', 'er', 'or', 'ist', 'ism', 'age', 'ure', 'ance', 'ence', 'ship', 'hood', 'dom'];
      const adjectiveEndings = ['able', 'ible', 'al', 'ar', 'ary', 'ful', 'ic', 'ical', 'ive', 'less', 'ous', 'y', 'ish', 'like', 'ant', 'ent'];
      const adverbEndings = ['ly', 'ward', 'wards', 'wise'];
      
      // Track classified words to avoid duplication
      const classified = new Set();
      
      // PRIORITY ORDER: Articles > Pronouns > Prepositions > Conjunctions > Interjections > Determiners > Auxiliary Verbs > Common Verbs > Common Adverbs > Common Adjectives > Morphological patterns
      
      const articlesWords = words.filter(word => {
        if (articles.includes(word) && !classified.has(word)) {
          classified.add(word);
          return true;
        }
        return false;
      });
      
      const pronounsWords = words.filter(word => {
        if (pronouns.includes(word) && !classified.has(word)) {
          classified.add(word);
          return true;
        }
        return false;
      });
      
      const prepositionsWords = words.filter(word => {
        if (prepositions.includes(word) && !classified.has(word)) {
          classified.add(word);
          return true;
        }
        return false;
      });
      
      const conjunctionsWords = words.filter(word => {
        if (conjunctions.includes(word) && !classified.has(word)) {
          classified.add(word);
          return true;
        }
        return false;
      });
      
      const interjectionsWords = words.filter(word => {
        if (interjections.includes(word) && !classified.has(word)) {
          classified.add(word);
          return true;
        }
        return false;
      });
      
      const determinersWords = words.filter(word => {
        if (determiners.includes(word) && !classified.has(word)) {
          classified.add(word);
          return true;
        }
        return false;
      });
      
      // Combine auxiliary and common verbs
      const allKnownVerbs = [...auxiliaryVerbs, ...commonVerbs];
      const verbsWords = words.filter(word => {
        if (classified.has(word)) return false;
        if (allKnownVerbs.includes(word)) {
          classified.add(word);
          return true;
        }
        // Check verb endings
        if (verbEndings.some(ending => word.endsWith(ending) && word.length > ending.length + 2)) {
          classified.add(word);
          return true;
        }
        return false;
      });
      
      const adverbsWords = words.filter(word => {
        if (classified.has(word)) return false;
        if (commonAdverbs.includes(word)) {
          classified.add(word);
          return true;
        }
        // Check adverb endings
        if (adverbEndings.some(ending => word.endsWith(ending) && word.length > ending.length + 2)) {
          classified.add(word);
          return true;
        }
        return false;
      });
      
      const adjectivesWords = words.filter(word => {
        if (classified.has(word)) return false;
        if (commonAdjectives.includes(word)) {
          classified.add(word);
          return true;
        }
        // Check adjective endings
        if (adjectiveEndings.some(ending => word.endsWith(ending) && word.length > ending.length + 2)) {
          classified.add(word);
          return true;
        }
        return false;
      });
      
      // Nouns: Everything else with noun endings or longer words
      const nounsWords = words.filter(word => {
        if (classified.has(word)) return false;
        if (nounEndings.some(ending => word.endsWith(ending) && word.length > ending.length + 2)) {
          classified.add(word);
          return true;
        }
        // Remaining longer words are likely nouns
        if (word.length > 3) {
          classified.add(word);
          return true;
        }
        return false;
      });
      
      // Use unique tokens for both display and counts
      const unique = {
        nouns: [...new Set(nounsWords)],
        verbs: [...new Set(verbsWords)],
        adjectives: [...new Set(adjectivesWords)],
        adverbs: [...new Set(adverbsWords)],
        pronouns: [...new Set(pronounsWords)],
        prepositions: [...new Set(prepositionsWords)],
        conjunctions: [...new Set(conjunctionsWords)],
        articles: [...new Set(articlesWords)],
        interjections: [...new Set(interjectionsWords)],
        determiners: [...new Set(determinersWords)]
      };

      setPosWords(unique);

      return {
        nouns: unique.nouns.length,
        verbs: unique.verbs.length,
        adjectives: unique.adjectives.length,
        adverbs: unique.adverbs.length,
        pronouns: unique.pronouns.length,
        prepositions: unique.prepositions.length,
        conjunctions: unique.conjunctions.length,
        articles: unique.articles.length,
        interjections: unique.interjections.length,
        determiners: unique.determiners.length
      };
    } catch (error) {
      console.error('POS analysis error:', error);
      return {
        nouns: 0, verbs: 0, adjectives: 0, adverbs: 0,
        pronouns: 0, prepositions: 0, conjunctions: 0, articles: 0,
        interjections: 0, determiners: 0
      };
    }
  }, [essay]);

  // Get grade based on score
  const getGrade = (score) => {
    if (score >= 9) return { grade: 'A+', color: '#10B981' };
    if (score >= 8) return { grade: 'A', color: '#10B981' };
    if (score >= 7) return { grade: 'B+', color: '#F59E0B' };
    if (score >= 6) return { grade: 'B', color: '#F59E0B' };
    if (score >= 5) return { grade: 'C+', color: '#EF4444' };
    if (score >= 4) return { grade: 'C', color: '#EF4444' };
    return { grade: 'D', color: '#6B7280' };
  };

  // Save essay to history
  const saveToHistory = (essayText, scoreValue) => {
    const newEntry = {
      id: Date.now(),
      essay: essayText,
      score: scoreValue,
      timestamp: new Date().toLocaleString(),
      wordCount: essayText.trim().split(/\s+/).filter(word => word.length > 0).length
    };
    setEssayHistory(prev => [newEntry, ...prev.slice(0, 9)]); // Keep only last 10
  };

  // Load essay from history
  const loadFromHistory = (entry) => {
    setEssay(entry.essay);
    setScore(entry.score);
    setShowHistory(false);
  };

  // Export results as text
  const exportResults = () => {
    if (!score) return;
    
    const content = `Essay Analysis Results
====================

Score: ${score.toFixed(1)}/10
Grade: ${getGrade(score).grade}
Word Count: ${essayStats.words}
Character Count: ${essayStats.characters}
Sentences: ${essayStats.sentences}
Paragraphs: ${essayStats.paragraphs}

Essay:
${essay}

Analysis Date: ${new Date().toLocaleString()}
Generated by Automatic Essay Scorer`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `essay-analysis-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Simulate analysis progress
  const simulateProgress = () => {
    setAnalysisProgress(0);
    const interval = setInterval(() => {
      setAnalysisProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + Math.random() * 15;
      });
    }, 200);
  };

  // Handle POS item click
  const handlePOSClick = (posType) => {
    setSelectedPOS(selectedPOS === posType ? null : posType);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!essay.trim()) {
      setError('Please enter an essay to score.');
      return;
    }

    setLoading(true);
    setError('');
    setScore(null);
    simulateProgress();

    try {
      const response = await axios.post('http://localhost:5000/predict', {
        essay: essay
      });
      
      setScore(response.data.score);
      saveToHistory(essay, response.data.score);
    } catch (err) {
      if (err.response) {
        setError(`Error: ${err.response.data.error || 'Failed to get prediction'}`);
      } else if (err.request) {
        setError('Error: Unable to connect to the server. Please make sure the backend is running.');
      } else {
        setError('Error: Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
      setAnalysisProgress(0);
    }
  };

  const handleClear = () => {
    setEssay('');
    setScore(null);
    setError('');
    setSelectedPOS(null);
    setPosWords({});
  };

  const gradeInfo = score !== null ? getGrade(score) : null;

  const radarData = useMemo(() => {
    const labels = ['Nouns','Verbs','Adjectives','Adverbs','Pronouns','Prepositions','Conjunctions','Articles','Interjections','Determiners'];
    const values = [
      posAnalysis.nouns,
      posAnalysis.verbs,
      posAnalysis.adjectives,
      posAnalysis.adverbs,
      posAnalysis.pronouns,
      posAnalysis.prepositions,
      posAnalysis.conjunctions,
      posAnalysis.articles,
      posAnalysis.interjections,
      posAnalysis.determiners
    ];
    return {
      labels,
      datasets: [
        {
          label: 'POS Distribution',
          data: values,
          backgroundColor: darkMode 
            ? 'rgba(99, 102, 241, 0.25)' 
            : 'rgba(99, 102, 241, 0.2)',
          borderColor: darkMode
            ? 'rgba(139, 92, 246, 1)'
            : 'rgba(99, 102, 241, 1)',
          borderWidth: 5,
          pointBackgroundColor: darkMode
            ? 'rgba(167, 139, 250, 1)'
            : 'rgba(99, 102, 241, 1)',
          pointBorderColor: darkMode ? '#1e1b4b' : '#fff',
          pointHoverBackgroundColor: darkMode ? '#a78bfa' : '#6366f1',
          pointHoverBorderColor: darkMode ? '#fff' : '#4f46e5',
          pointRadius: 7,
          pointHoverRadius: 10,
          pointHitRadius: 15,
          pointBorderWidth: 3,
          fill: true,
          tension: 0.1
        }
      ]
    };
  }, [posAnalysis, darkMode]);

  const radarOptions = useMemo(() => {
    const labelColor = darkMode ? '#e2e8f0' : '#1e293b';
    const gridColor = darkMode ? 'rgba(99, 102, 241, 0.15)' : 'rgba(99, 102, 241, 0.2)';
    const angleLineColor = darkMode ? 'rgba(139, 92, 246, 0.3)' : 'rgba(99, 102, 241, 0.25)';
    return {
      responsive: true,
      maintainAspectRatio: false,
      devicePixelRatio: (typeof window !== 'undefined' && window.devicePixelRatio >= 1.5) ? 2 : 1,
      animation: {
        duration: 1500,
        easing: 'easeOutQuart'
      },
      elements: {
        line: { 
          borderWidth: 4.5,
          borderJoinStyle: 'round',
          borderCapStyle: 'round'
        },
        point: { 
          radius: 7,
          hoverRadius: 10,
          hitRadius: 15,
          borderWidth: 3
        }
      },
      plugins: { 
        legend: { display: false },
        tooltip: {
          backgroundColor: darkMode ? 'rgba(30, 27, 75, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          titleColor: darkMode ? '#e2e8f0' : '#1e293b',
          bodyColor: darkMode ? '#cbd5e1' : '#475569',
          borderColor: darkMode ? '#6366f1' : '#8b5cf6',
          borderWidth: 2,
          padding: 12,
          titleFont: { size: 14, weight: 'bold' },
          bodyFont: { size: 13, weight: '500' },
          cornerRadius: 10,
          displayColors: false,
          callbacks: {
            label: function(context) {
              return `${context.label}: ${context.parsed.r} ${context.parsed.r === 1 ? 'word' : 'words'}`;
            }
          }
        }
      },
      scales: {
        r: {
          beginAtZero: true,
          min: 0,
          max: Math.max(Math.max(...Object.values(posAnalysis)) || 1, 10),
          angleLines: { 
            color: angleLineColor, 
            lineWidth: 1.5 
          },
          grid: { 
            color: gridColor, 
            lineWidth: 1.5,
            circular: true
          },
          pointLabels: {
            color: labelColor,
            font: { 
              size: 16, 
              weight: '700',
              family: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
            },
            padding: 12,
            backdropPadding: 6
          },
          ticks: { 
            display: true,
            color: darkMode ? 'rgba(226, 232, 240, 0.6)' : 'rgba(100, 116, 139, 0.6)',
            font: { size: 13, weight: '600' },
            stepSize: 1,
            backdropColor: darkMode ? 'rgba(30, 27, 75, 0.8)' : 'rgba(255, 255, 255, 0.8)',
            backdropPadding: 6
          }
        }
      }
    };
  }, [darkMode, posAnalysis]);

  return (
    <div className={`app ${darkMode ? 'dark-mode' : ''}`}>
      <header className="app-header">
        <div className="header-content">
          <div className="header-top">
            <h1>🎓 Automatic Essay Scorer</h1>
            <div className="header-controls">
              <button 
                className="theme-toggle"
                onClick={() => setDarkMode(!darkMode)}
                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {darkMode ? '☀️' : '🌙'}
              </button>
              <button 
                className="history-toggle"
                onClick={() => {
                  setShowHistory(prev => {
                    const next = !prev;
                    if (next) setShowPOSAnalysis(false);
                    return next;
                  });
                }}
                title="View Essay History"
              >
                📚 History ({essayHistory.length})
              </button>
              <button 
                className="pos-toggle"
                onClick={() => {
                  setShowPOSAnalysis(prev => {
                    const next = !prev;
                    if (next) setShowHistory(false);
                    return next;
                  });
                }}
                title="Show Parts of Speech Analysis"
              >
                🔤 Grammar
              </button>
            </div>
          </div>
          <p>Essay scoring using Word2Vec and XGBoost</p>
        </div>
      </header>

      <main className="app-main">
        <div className={`container two-column ${showPOSAnalysis ? 'grammar-expanded' : ''}`}>
          <div className="left-panel">
            <form onSubmit={handleSubmit} className="essay-form">
              <div className="form-group">
                <label htmlFor="essay">Enter your essay:</label>
                <textarea
                  id="essay"
                  value={essay}
                  onChange={(e) => setEssay(e.target.value)}
                  placeholder="Type your essay here... Start writing to see real-time statistics!"
                  disabled={loading}
                />
              </div>
              
              <div className="form-actions">
                <button 
                  type="submit" 
                  disabled={loading || !essay.trim()}
                  className="submit-btn"
                >
                  {loading ? (
                    <span className="loading-text">
                      <span className="spinner"></span>
                      Analyzing...
                    </span>
                  ) : (
                    '🚀 Score Essay'
                  )}
                </button>
                
                <button 
                  type="button" 
                  onClick={handleClear}
                  className="clear-btn"
                  disabled={loading}
                >
                  🗑️ Clear
                </button>
              </div>
            </form>

            {error && (
              <div className="error-message">
                <span className="error-icon">⚠️</span>
                {error}
              </div>
            )}

            {loading && (
              <div className="progress-panel">
                <div className="progress-header">
                  <h3>🔍 Analyzing Your Essay</h3>
                  <span className="progress-percentage">{Math.round(analysisProgress)}%</span>
                </div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill"
                    style={{ width: `${analysisProgress}%` }}
                  ></div>
                </div>
                <div className="progress-steps">
                  <div className={`step ${analysisProgress > 20 ? 'completed' : ''}`}>
                    <span className="step-icon">📝</span>
                    <span>Processing text</span>
                  </div>
                  <div className={`step ${analysisProgress > 50 ? 'completed' : ''}`}>
                    <span className="step-icon">🧠</span>
                    <span>AI analysis</span>
                  </div>
                  <div className={`step ${analysisProgress > 80 ? 'completed' : ''}`}>
                    <span className="step-icon">📊</span>
                    <span>Generating score</span>
                  </div>
                </div>
              </div>
            )}

            {score !== null && (
              <div className="score-display">
                <div className="score-header">
                  <h2>📊 Essay Analysis Results</h2>
                  <button 
                    className="export-btn"
                    onClick={exportResults}
                    title="Export Results"
                  >
                    📥 Export
                  </button>
                </div>
                
                <div className="score-content">
                  <div className="score-main">
                    <div className="score-circle">
                      <div className="score-value">{score.toFixed(1)}</div>
                      <div className="score-max">/ 10</div>
                    </div>
                    
                    <div className="grade-display">
                      <div 
                        className="grade-badge"
                        style={{ backgroundColor: gradeInfo.color }}
                      >
                        {gradeInfo.grade}
                      </div>
                    </div>
                  </div>
                  
                  <div className="score-details">
                    <div className="score-bar-container">
                      <div className="score-bar">
                        <div 
                          className="score-fill" 
                          style={{ 
                            width: `${(score / 10) * 100}%`,
                            backgroundColor: gradeInfo.color
                          }}
                        ></div>
                      </div>
                    </div>
                    
                    <div className="score-feedback">
                      {score >= 8.5 && "🎉 Excellent work! Your essay demonstrates strong writing skills."}
                      {score >= 7 && score < 8.5 && "👍 Good job! Your essay shows solid understanding and structure."}
                      {score >= 5.5 && score < 7 && "📝 Fair work. Consider improving organization and clarity."}
                      {score < 5.5 && "💪 Keep practicing! Focus on structure, grammar, and content development."}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="right-panel">
            {showHistory ? (
              <div className="history-panel">
                <div className="history-header">
                  <h3>📚 Essay History</h3>
                  <button 
                    className="close-history"
                    onClick={() => setShowHistory(false)}
                  >
                    ✕
                  </button>
                </div>
                <div className="history-content">
                  {essayHistory.length === 0 ? (
                    <p className="no-history">No essays analyzed yet. Start writing to see your history!</p>
                  ) : (
                    essayHistory.map(entry => (
                      <div key={entry.id} className="history-item">
                        <div className="history-info">
                          <div className="history-score">
                            <span className="score-value">{entry.score.toFixed(1)}</span>
                            <span className="score-grade">{getGrade(entry.score).grade}</span>
                          </div>
                          <div className="history-details">
                            <p className="history-essay">{entry.essay.substring(0, 100)}...</p>
                            <div className="history-meta">
                              <span>{entry.wordCount} words</span>
                              <span>{entry.timestamp}</span>
                            </div>
                          </div>
                        </div>
                        <button 
                          className="load-essay-btn"
                          onClick={() => loadFromHistory(entry)}
                        >
                          Load
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : showPOSAnalysis ? (
              <div className="pos-panel">
                <div className="pos-header">
                  <h3>🔤 Parts of Speech</h3>
                  <button 
                    className="close-pos"
                    onClick={() => setShowPOSAnalysis(false)}
                  >
                    ✕
                  </button>
                </div>
                
                {/* Toggle buttons for POS Overview and POS Analysis */}
                <div className="pos-mode-toggle">
                  <button 
                    className={`mode-btn ${posViewMode === 'overview' ? 'active' : ''}`}
                    onClick={() => setPosViewMode('overview')}
                  >
                    📊 POS Overview
                  </button>
                  <button 
                    className={`mode-btn ${posViewMode === 'analysis' ? 'active' : ''}`}
                    onClick={() => setPosViewMode('analysis')}
                  >
                    📈 POS Analysis
                  </button>
                </div>

                {posViewMode === 'overview' ? (
                  <>
                    {/* POS Overview - Shows categories that can be clicked */}
                    <div className="pos-overview-grid">
                      <div 
                        className={`pos-item ${selectedPOS === 'nouns' ? 'selected' : ''}`}
                        onClick={() => handlePOSClick('nouns')}
                      >
                        <span className="pos-label">📝 Nouns</span>
                        <span className="pos-count">{posAnalysis.nouns}</span>
                      </div>
                      <div 
                        className={`pos-item ${selectedPOS === 'verbs' ? 'selected' : ''}`}
                        onClick={() => handlePOSClick('verbs')}
                      >
                        <span className="pos-label">🏃 Verbs</span>
                        <span className="pos-count">{posAnalysis.verbs}</span>
                      </div>
                      <div 
                        className={`pos-item ${selectedPOS === 'adjectives' ? 'selected' : ''}`}
                        onClick={() => handlePOSClick('adjectives')}
                      >
                        <span className="pos-label">🎨 Adjectives</span>
                        <span className="pos-count">{posAnalysis.adjectives}</span>
                      </div>
                      <div 
                        className={`pos-item ${selectedPOS === 'adverbs' ? 'selected' : ''}`}
                        onClick={() => handlePOSClick('adverbs')}
                      >
                        <span className="pos-label">⚡ Adverbs</span>
                        <span className="pos-count">{posAnalysis.adverbs}</span>
                      </div>
                      <div 
                        className={`pos-item ${selectedPOS === 'pronouns' ? 'selected' : ''}`}
                        onClick={() => handlePOSClick('pronouns')}
                      >
                        <span className="pos-label">👤 Pronouns</span>
                        <span className="pos-count">{posAnalysis.pronouns}</span>
                      </div>
                      <div 
                        className={`pos-item ${selectedPOS === 'prepositions' ? 'selected' : ''}`}
                        onClick={() => handlePOSClick('prepositions')}
                      >
                        <span className="pos-label">🔗 Prepositions</span>
                        <span className="pos-count">{posAnalysis.prepositions}</span>
                      </div>
                      <div 
                        className={`pos-item ${selectedPOS === 'conjunctions' ? 'selected' : ''}`}
                        onClick={() => handlePOSClick('conjunctions')}
                      >
                        <span className="pos-label">🔀 Conjunctions</span>
                        <span className="pos-count">{posAnalysis.conjunctions}</span>
                      </div>
                      <div 
                        className={`pos-item ${selectedPOS === 'articles' ? 'selected' : ''}`}
                        onClick={() => handlePOSClick('articles')}
                      >
                        <span className="pos-label">📰 Articles</span>
                        <span className="pos-count">{posAnalysis.articles}</span>
                      </div>
                      <div 
                        className={`pos-item ${selectedPOS === 'interjections' ? 'selected' : ''}`}
                        onClick={() => handlePOSClick('interjections')}
                      >
                        <span className="pos-label">💭 Interjections</span>
                        <span className="pos-count">{posAnalysis.interjections}</span>
                      </div>
                      <div 
                        className={`pos-item ${selectedPOS === 'determiners' ? 'selected' : ''}`}
                        onClick={() => handlePOSClick('determiners')}
                      >
                        <span className="pos-label">🎯 Determiners</span>
                        <span className="pos-count">{posAnalysis.determiners}</span>
                      </div>
                    </div>
                    
                    {/* Word list appears when clicked */}
                    {selectedPOS && posWords[selectedPOS] && posWords[selectedPOS].length > 0 && (
                      <div className="pos-words-display">
                        <div className="pos-words-header">
                          <h4>
                            {selectedPOS === 'nouns' && '📝 Nouns Found:'}
                            {selectedPOS === 'verbs' && '🏃 Verbs Found:'}
                            {selectedPOS === 'adjectives' && '🎨 Adjectives Found:'}
                            {selectedPOS === 'adverbs' && '⚡ Adverbs Found:'}
                            {selectedPOS === 'pronouns' && '👤 Pronouns Found:'}
                            {selectedPOS === 'prepositions' && '🔗 Prepositions Found:'}
                            {selectedPOS === 'conjunctions' && '🔀 Conjunctions Found:'}
                            {selectedPOS === 'articles' && '📰 Articles Found:'}
                            {selectedPOS === 'interjections' && '💭 Interjections Found:'}
                            {selectedPOS === 'determiners' && '🎯 Determiners Found:'}
                          </h4>
                          <button 
                            className="close-words"
                            onClick={() => setSelectedPOS(null)}
                          >
                            ✕
                          </button>
                        </div>
                        <div className="pos-words-grid">
                          {posWords[selectedPOS].map((word, index) => (
                            <span key={index} className="pos-word-tag">
                              {word}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {/* POS Analysis - Shows spider/radar chart */}
                    <div className="pos-analysis-view">
                      <div className="radar-wrap-full">
                        <Radar data={radarData} options={radarOptions} />
                      </div>
                    </div>
                  </>
                )}
                
                <div className="pos-summary">
                  <p>
                    <strong>Total Words Analyzed:</strong> {essayStats.words} words
                  </p>
                  <p>
                    <strong>Vocabulary Diversity:</strong> {
                      Object.values(posAnalysis).reduce((sum, count) => sum + count, 0) > 0 
                        ? Math.round((Object.values(posAnalysis).filter(count => count > 0).length / Object.keys(posAnalysis).length) * 100)
                        : 0
                    }% of word types used
                  </p>
                </div>
              </div>
            ) : (
              <div className="stats-panel vertical">
                <div className="stat-item">
                  <span className="stat-number">{essayStats.words}</span>
                  <span className="stat-label">Words</span>
                </div>
                <div className="stat-item">
                  <span className="stat-number">{essayStats.characters}</span>
                  <span className="stat-label">Characters</span>
                </div>
                <div className="stat-item">
                  <span className="stat-number">{essayStats.sentences}</span>
                  <span className="stat-label">Sentences</span>
                </div>
                <div className="stat-item">
                  <span className="stat-number">{essayStats.paragraphs}</span>
                  <span className="stat-label">Paragraphs</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="app-footer">
        <p>🤖 Powered by Word2Vec embeddings and XGBoost regression • Built with ❤️ for better education</p>
      </footer>
    </div>
  );
}

export default App;
