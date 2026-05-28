import React, { useState, useEffect, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

// DUMMY MATH QUESTION BANK DATA
const MOCK_QUESTION_BANK = [
  { id: 1, tier: 'Beginner', text: "What is the value of $x$ in the equation $x + 5 = 12$?", options: ["x = 5", "x = 7", "x = 12", "x = 17"], correct: 1 },
  { id: 2, tier: 'Beginner', text: "Calculate the area of a square with a side length of $4\\text{ cm}$.", options: ["8 cm²", "12 cm²", "16 cm²", "20 cm²"], correct: 2 },
  { id: 3, tier: 'Beginner', text: "Solve: $2x = 20$. What is $x$?", options: ["x = 2", "x = 5", "x = 10", "x = 40"], correct: 2 },
  
  { id: 4, tier: 'Intermediate', text: "Find the roots of the quadratic equation $x^2 - 5x + 6 = 0$.", options: ["x = 1, 6", "x = 2, 3", "x = -2, -3", "x = 0, 5"], correct: 1 },
  { id: 5, tier: 'Intermediate', text: "What is the derivative of $f(x) = 3x^2$ with respect to $x$?", options: ["3x", "6x", "6x²", "x³"], correct: 1 },
  { id: 6, tier: 'Intermediate', text: "Simplify the expression: $\\sqrt{50} + \\sqrt{2}$.", options: ["$5\\sqrt{2}$", "$6\\sqrt{2}$", "$2\\sqrt{13}$", "$52$"], correct: 1 },

  { id: 7, tier: 'Advanced', text: "Evaluate the definite integral: $\\int_{0}^{2} 3x^2 \\,dx$.", options: ["4", "6", "8", "12"], correct: 2 },
  { id: 8, tier: 'Advanced', text: "Find the value of $\\lim_{x \\to 0} \\frac{\\sin(x)}{x}$.", options: ["0", "1", "Undefined", "Infinity"], correct: 1 },

  { id: 9, tier: 'Expert', text: "Determine the vertex of the parabola defined by $y = 2x^2 - 8x + 5$.", options: ["(2, -3)", "(-2, 3)", "(4, 5)", "(2, 5)"], correct: 0 },
  { id: 10, tier: 'Expert', text: "Identify the standard sum of the infinite geometric series: $\\sum_{n=0}^{\\infty} \\left(\\frac{1}{2}\\right)^n$.", options: ["1", "1.5", "2", "Infinity"], correct: 2 },

  { id: 11, tier: 'Master', text: "Solve the differential equation $\\frac{dy}{dx} = 3y$ given the initial condition $y(0) = 5$.", options: ["$y = 5e^{3x}$", "$y = 3e^{5x}$", "$y = 5x^3$", "$y = e^{15x}$"], correct: 0 }
];

const TIER_ORDER = ['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Master'];
const MAX_QUESTIONS = 10;

// LaTeX Parser Engine using KaTeX
function LatexRenderer({ text }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const parts = text.split(/(\$[^\$]+\$)/g);
    containerRef.current.innerHTML = '';

    parts.forEach(part => {
      const span = document.createElement('span');
      if (part.startsWith('$') && part.endsWith('$')) {
        const formula = part.slice(1, -1);
        try {
          katex.render(formula, span, { throwOnError: false });
        } catch (err) {
          span.textContent = part;
        }
      } else {
        span.textContent = part;
      }
      containerRef.current.appendChild(span);
    });
  }, [text]);

  return <div ref={containerRef} className="inline-block" />;
}

export default function App() {
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [questionCount, setQuestionCount] = useState(0);
  const [currentTier, setCurrentTier] = useState('Beginner');
  const [streak, setStreak] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [history, setHistory] = useState([]);
  const [startTime, setStartTime] = useState(null);
  const [isCompleted, setIsCompleted] = useState(false);

  const startQuiz = () => {
    setQuizStarted(true);
    setQuestionCount(1);
    setCurrentTier('Beginner');
    setStreak(0);
    setHistory([]);
    setIsCompleted(false);
    setSelectedOption(null);
    
    const firstQuestion = MOCK_QUESTION_BANK.find(q => q.tier === 'Beginner');
    setCurrentQuestion(firstQuestion);
    setStartTime(Date.now());
  };

  const handleAnswerSubmission = () => {
    if (selectedOption === null) return;

    const responseTimeMs = Date.now() - startTime;
    const isCorrect = selectedOption === currentQuestion.correct;
    
    const record = {
      id: currentQuestion.id,
      questionText: currentQuestion.text,
      tier: currentTier,
      isCorrect,
      responseTimeMs
    };
    const updatedHistory = [...history, record];
    setHistory(updatedHistory);

    if (questionCount >= MAX_QUESTIONS) {
      setIsCompleted(true);
      return;
    }

    let nextTier = currentTier;
    let nextStreak = streak;

    if (isCorrect) {
      nextStreak += 1;
      if (nextStreak >= 2) {
        const currentIdx = TIER_ORDER.indexOf(currentTier);
        if (currentIdx < TIER_ORDER.length - 1) {
          // If student answered under 7 seconds, jump 2 tiers
          nextTier = (responseTimeMs < 7000 && currentIdx < TIER_ORDER.length - 2)
            ? TIER_ORDER[currentIdx + 2]
            : TIER_ORDER[currentIdx + 1];
          nextStreak = 0;
        }
      }
    } else {
      nextStreak = 0;
      const currentIdx = TIER_ORDER.indexOf(currentTier);
      if (currentIdx > 0) {
        nextTier = TIER_ORDER[currentIdx - 1];
      }
    }

    setCurrentTier(nextTier);
    setStreak(nextStreak);
    setSelectedOption(null);
    setQuestionCount(prev => prev + 1);

    const excludedIds = updatedHistory.map(h => h.id);
    let candidates = MOCK_QUESTION_BANK.filter(q => q.tier === nextTier && !excludedIds.includes(q.id));
    
    if (candidates.length === 0) {
      candidates = MOCK_QUESTION_BANK.filter(q => !excludedIds.includes(q.id));
    }

    if (candidates.length > 0) {
      const randomQuestion = candidates[Math.floor(Math.random() * candidates.length)];
      setCurrentQuestion(randomQuestion);
      setStartTime(Date.now());
    } else {
      setIsCompleted(true);
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="brand-wrapper">
          <div className="status-dot" />
          <h1 className="brand-title">VIDHYA SETU</h1>
        </div>
        <span className="version-badge">Adaptive Core v1.0</span>
      </header>

      <main className="main-workspace">
        {!quizStarted ? (
          <div className="card text-center">
            <h2 className="mb-2" style={{ color: '#ffffff', margin: '0 0 0.75rem 0' }}>Adaptive Assessment Module</h2>
            <p className="description-text mb-6">
              This engine measures response velocity metrics and historical calibration patterns to change question difficulty levels silently.
            </p>
            <button onClick={startQuiz} className="primary-button active">
              Initialize Engine Session
            </button>
          </div>
        ) : isCompleted ? (
          <div className="card">
            <div className="text-center mb-6">
              <h2 className="mb-2" style={{ color: '#34d399', fontSize: '1.75rem', margin: '0' }}>Assessment Finished</h2>
              <p className="description-text">Performance summary metrics</p>
            </div>

            <div className="analytics-grid">
              <div className="analytics-box text-center">
                <span className="analytics-label">Final Tier Level</span>
                <span className="analytics-value">{currentTier}</span>
              </div>
              <div className="analytics-box text-center">
                <span className="analytics-label">Accuracy Score</span>
                <span className="analytics-value highlight">
                  {Math.round((history.filter(h => h.isCorrect).length / MAX_QUESTIONS) * 100)}%
                </span>
              </div>
              <div className="analytics-box text-center">
                <span className="analytics-label">Total Items Logged</span>
                <span className="analytics-value">{history.length} / {MAX_QUESTIONS}</span>
              </div>
            </div>

            <h3 className="analytics-label mb-3" style={{ fontSize: '0.85rem' }}>Asynchronous Event History</h3>
            <div className="history-log">
              {history.map((log, index) => (
                <div key={index} className="log-item">
                  <div className="log-left">
                    <div className={`log-indicator ${log.isCorrect ? 'correct' : 'incorrect'}`} />
                    <div className="log-text">
                      <LatexRenderer text={log.questionText} />
                    </div>
                  </div>
                  <div className="log-right">
                    <span className="log-tier">{log.tier}</span>
                    <span className="log-time">{(log.responseTimeMs / 1000).toFixed(2)}s</span>
                  </div>
                </div>
              ))}
            </div>

            <button onClick={startQuiz} className="primary-button active" style={{ marginTop: '1.5rem' }}>
              Restart Quiz Session
            </button>
          </div>
        ) : (
          <div style={{ width: '100%', maxWidth: '42rem' }}>
            <div className="diagnostics-panel">
              <div className="progress-text">
                <span className="tier-label">Adaptive Tier:</span>
                <span className="tier-value">{currentTier}</span>
              </div>
              <div className="progress-text">
                Item Progress: <span className="progress-number">{questionCount}</span> / <span className="progress-number">{MAX_QUESTIONS}</span>
              </div>
            </div>

            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${(questionCount / MAX_QUESTIONS) * 100}%` }} />
            </div>

            <div className="card">
              <div className="question-text">
                <LatexRenderer text={currentQuestion?.text || ''} />
              </div>

              <div className="options-grid">
                {currentQuestion?.options.map((option, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedOption(idx)}
                    className={`option-button ${selectedOption === idx ? 'selected' : ''}`}
                  >
                    {option}
                  </button>
                ))}
              </div>

              <button
                disabled={selectedOption === null}
                onClick={handleAnswerSubmission}
                className={`primary-button ${selectedOption !== null ? 'active' : 'disabled'}`}
              >
                Submit Response
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}