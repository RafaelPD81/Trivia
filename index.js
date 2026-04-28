const OPEN_TRIVIA_API = 'https://opentdb.com/api.php';

const QUIZ_CATEGORIES = [
  { id: '9', name: 'Conhecimentos Gerais', emoji: '🌍' },
  { id: '15', name: 'Jogos', emoji: '🎮' },
  { id: '21', name: 'Esportes', emoji: '⚽' },
  { id: '23', name: 'História', emoji: '📚' },
  { id: '27', name: 'Animais', emoji: '🦁' },
  { id: '28', name: 'Veículos', emoji: '🚗' },
];

const DIFFICULTIES = [
  { value: 'easy', label: 'Fácil', description: 'Perfeito para iniciantes', stars: '⭐' },
  { value: 'medium', label: 'Média', description: 'Desafio moderado', stars: '⭐⭐' },
  { value: 'hard', label: 'Difícil', description: 'Para especialistas', stars: '⭐⭐⭐' },
];

const quizState = {
  playerName: '',
  selectedCategory: null,
  selectedDifficulty: null,
  questions: [],
  currentQuestionIndex: 0,
  answers: [],
  isAnswered: false,
  isFinished: false,
  score: 0,
  currentPage: 'welcome',
  selectedAnswerIndex: null,
  isLoading: false,
  currentAnswers: []
};

function decodeHTMLEntities(text) {
  const textArea = document.createElement('textarea');
  textArea.innerHTML = text;
  return textArea.value;
}

async function translateText(text) {
  if (!text) return '';
  try {
    const decodedText = decodeHTMLEntities(text);
    const response = await fetch(
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=pt-BR&q=${encodeURIComponent(decodedText)}`
    );
    const data = await response.json();
    return data[0][0] || decodedText;
  } catch (error) {
    console.error('Erro na tradução:', error);
    return decodeHTMLEntities(text);
  }
}

function shuffleArray(array) {
  return [...array].sort(() => Math.random() - 0.5);
}

function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `alert alert-${type}`;
  notification.textContent = message;
  notification.style.position = 'fixed';
  notification.style.top = '20px';
  notification.style.right = '20px';
  notification.style.zIndex = '9999';
  notification.style.maxWidth = '400px';
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.style.opacity = '0';
    notification.style.transition = 'opacity 0.3s ease-out';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

async function fetchQuizQuestions(category, difficulty, amount = 5) {
  try {
    quizState.isLoading = true;
    
    const params = new URLSearchParams({
      amount: amount.toString(),
      category,
      difficulty,
      type: 'multiple',
    });

    const response = await fetch(`${OPEN_TRIVIA_API}?${params}`);
    const data = await response.json();

    if (data.response_code !== 0 || !data.results || data.results.length === 0) {
      throw new Error('Nenhuma questão encontrada');
    }

    const translatedQuestions = await Promise.all(
      data.results.map(async (q) => ({
        question: await translateText(q.question),
        correct_answer: await translateText(q.correct_answer),
        incorrect_answers: await Promise.all(
          q.incorrect_answers.map(ans => translateText(ans))
        ),
      }))
    );

    quizState.isLoading = false;
    return translatedQuestions;
  } catch (error) {
    console.error('Erro ao buscar questões:', error);
    quizState.isLoading = false;
    showNotification('Erro ao carregar questões. Tente novamente.', 'error');
    throw error;
  }
}

function setPlayerName(name) {
  quizState.playerName = name.trim();
}

function selectCategory(category) {
  quizState.selectedCategory = category;
}

function selectDifficulty(difficulty) {
  quizState.selectedDifficulty = difficulty;
}

function loadQuestions(questions) {
  quizState.questions = questions;
  quizState.currentQuestionIndex = 0;
  quizState.answers = new Array(questions.length).fill(null);
  quizState.isAnswered = false;
  quizState.isFinished = false;
  quizState.score = 0;
  quizState.selectedAnswerIndex = null;
  quizState.currentAnswers = shuffleArray([
    { text: quizState.questions[0].correct_answer, isCorrect: true },
    ...quizState.questions[0].incorrect_answers.map(ans => ({ text: ans, isCorrect: false })),
  ])
}

function answerQuestion(isCorrect) {
  quizState.answers[quizState.currentQuestionIndex] = isCorrect;
  if (isCorrect) {
    quizState.score++;
    showNotification('✓ Resposta correta!', 'success');
  } else {
    showNotification('✗ Resposta incorreta!', 'error');
  }
  quizState.isAnswered = true;
}

function nextQuestion() {
  quizState.currentQuestionIndex++;
  if (quizState.currentQuestionIndex >= quizState.questions.length) {
    quizState.isFinished = true;
  } else {
    quizState.isAnswered = false;
    quizState.selectedAnswerIndex = null;
    quizState.currentAnswers = shuffleArray([
      { text: quizState.questions[quizState.currentQuestionIndex].correct_answer, isCorrect: true },
      ...quizState.questions[quizState.currentQuestionIndex].incorrect_answers.map(ans => ({ text: ans, isCorrect: false })),
    ])
  }
}

function resetQuiz() {
  quizState.selectedCategory = null;
  quizState.selectedDifficulty = null;
  quizState.questions = [];
  quizState.currentQuestionIndex = 0;
  quizState.answers = [];
  quizState.isAnswered = false;
  quizState.isFinished = false;
  quizState.score = 0;
  quizState.selectedAnswerIndex = null;
}

function getCurrentQuestion() {
  if (quizState.questions.length === 0) return null;
  return quizState.questions[quizState.currentQuestionIndex];
}

// function getShuffledAnswers() {
//   const question = getCurrentQuestion();
//   if (!question) return [];

//   const allAnswers = [
//     { text: question.correct_answer, isCorrect: true },
//     ...question.incorrect_answers.map(ans => ({ text: ans, isCorrect: false })),
//   ];

//   return shuffleArray(allAnswers);
// }

function getProgressPercentage() {
  if (quizState.questions.length === 0) return 0;
  return ((quizState.currentQuestionIndex + 1) / quizState.questions.length) * 100;
}

function renderWelcomePage() {
  const container = document.getElementById('app');
  container.innerHTML = `
    <div class="min-h-screen bg-gradient-to-br from-white to-gray-50 flex items-center justify-center p-4">
      <div class="max-w-md w-full">
        <div class="text-center mb-8">
          <div class="w-20 h-20 bg-gradient-to-br from-[#001f3f] to-[#ff6b35] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <span class="text-4xl">❓</span>
          </div>
          <h1 class="text-4xl font-bold text-[#001f3f] mb-2">Quiz Interativo</h1>
          <p class="text-gray-600 text-lg">Teste seus conhecimentos e divirta-se!</p>
        </div>

        <div class="quiz-card mb-6">
          <label class="block text-sm font-semibold text-[#001f3f] mb-3">Qual é o seu nome?</label>
          <input 
            type="text" 
            id="playerNameInput" 
            placeholder="Digite seu nome..." 
            class="w-full"
            onkeypress="if(event.key === 'Enter') handleStartQuiz()"
          />
          <button 
            onclick="handleStartQuiz()" 
            class="btn-primary w-full mt-6"
          >
            Começar Quiz
          </button>
        </div>

        <div class="alert alert-info text-center">
          <p class="text-sm">
            <span class="font-semibold">5+ questões</span> • 
            <span class="font-semibold">3 dificuldades</span> • 
            <span class="font-semibold">Múltiplas categorias</span>
          </p>
        </div>
      </div>
    </div>
  `;
  
  document.getElementById('playerNameInput').focus();
}

function renderCategoryPage() {
  const container = document.getElementById('app');
  const categoriesHTML = QUIZ_CATEGORIES.map(cat => `
    <button 
      onclick="handleSelectCategory('${cat.id}')" 
      class="quiz-card p-6 rounded-xl border-2 border-gray-200 hover:border-[#001f3f] hover:shadow-lg transition-all duration-300 text-left cursor-pointer"
    >
      <div class="flex items-center gap-3">
        <span class="text-3xl">${cat.emoji}</span>
        <h3 class="text-xl font-bold text-[#001f3f]">${cat.name}</h3>
      </div>
    </button>
  `).join('');

  container.innerHTML = `
    <div class="min-h-screen bg-gradient-to-br from-white to-gray-50 p-4">
      <div class="max-w-2xl mx-auto">
        <button 
          onclick="handleBack('welcome')" 
          class="btn-secondary mb-6"
        >
          ← Voltar
        </button>

        <h2 class="text-3xl font-bold text-[#001f3f] mb-2">Escolha uma Categoria</h2>
        <p class="text-gray-600 mb-8">Selecione o tema das questões:</p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${categoriesHTML}
        </div>
      </div>
    </div>
  `;
}

function renderDifficultyPage() {
  const container = document.getElementById('app');
  const difficultiesHTML = DIFFICULTIES.map((diff) => `
    <button 
      onclick="handleSelectDifficulty('${diff.value}')" 
      class="quiz-card p-6 rounded-xl border-2 border-yellow-300 hover:border-[#001f3f] hover:shadow-lg transition-all duration-300 text-left cursor-pointer"
    >
      <h3 class="text-xl font-bold text-[#ff6b35]">${diff.label}</h3>
      <p class="text-gray-600 text-sm mt-2">${diff.description}</p>
      <p class="text-yellow-500 mt-3">${diff.stars}</p>
    </button>
  `).join('');

  container.innerHTML = `
    <div class="min-h-screen bg-gradient-to-br from-white to-gray-50 p-4">
      <div class="max-w-2xl mx-auto">
        <button 
          onclick="handleBack('category')" 
          class="btn-secondary mb-6"
        >
          ← Voltar
        </button>

        <h2 class="text-3xl font-bold text-[#001f3f] mb-2">Escolha a Dificuldade</h2>
        <p class="text-gray-600 mb-8">Selecione o nível de dificuldade das questões:</p>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          ${difficultiesHTML}
        </div>
      </div>
    </div>
  `;
}

function renderQuizPage() {
  const container = document.getElementById('app');
  const question = getCurrentQuestion();
  const answers = quizState.currentAnswers;
  const progressPercentage = getProgressPercentage();

  if (!question) {
    container.innerHTML = `
      <div class="min-h-screen bg-gradient-to-br from-white to-gray-50 flex items-center justify-center p-4">
        <div class="text-center">
          <div class="w-12 h-12 animate-spin text-[#001f3f] mx-auto mb-4">⏳</div>
          <p class="text-gray-600 font-semibold">Carregando próxima questão...</p>
        </div>
      </div>
    `;
    return;
  }

  const answersHTML = answers.map((answer, index) => {
    const isSelected = quizState.selectedAnswerIndex === index;
    const isCorrect = answer.isCorrect;
    const showCorrect = quizState.isAnswered && isCorrect;
    const showIncorrect = quizState.isAnswered && isSelected && !isCorrect;

    let borderClass = 'border-2 border-gray-200 hover:border-[#001f3f]';
    let bgClass = '';
    let iconHTML = '';

    if (showCorrect) {
      borderClass = 'border-2 border-green-500';
      bgClass = 'bg-green-50';
      iconHTML = '<span class="text-green-500 text-2xl">✓</span>';
    } else if (showIncorrect) {
      borderClass = 'border-2 border-red-500';
      bgClass = 'bg-red-50';
      iconHTML = '<span class="text-red-500 text-2xl">✗</span>';
    } else if (isSelected && !quizState.isAnswered) {
      borderClass = 'border-2 border-[#001f3f]';
      bgClass = 'bg-blue-50';
    }

    return `
      <button 
        onclick="handleAnswerClick(${index}, ${isCorrect})" 
        ${quizState.isAnswered ? 'disabled' : ''}
        class="p-6 rounded-xl text-left transition-all duration-300 ${borderClass} ${bgClass} ${quizState.isAnswered ? 'cursor-default' : 'cursor-pointer'}"
      >
        <div class="flex items-start gap-4">
          <div class="flex-1">
            <p class="font-semibold text-gray-800">${answer.text}</p>
          </div>
          ${iconHTML}
        </div>
      </button>
    `;
  }).join('');

  const feedbackHTML = quizState.isAnswered ? `
    <div class="p-4 rounded-lg text-center font-semibold mb-8 ${
      answers[quizState.selectedAnswerIndex]?.isCorrect
        ? 'alert alert-success'
        : 'alert alert-error'
    }">
      ${answers[quizState.selectedAnswerIndex]?.isCorrect 
        ? '✓ Resposta correta! Parabéns!' 
        : '✗ Resposta incorreta. Tente novamente na próxima!'}
    </div>
  ` : '';

  const nextButtonHTML = quizState.isAnswered ? `
    <div class="fixed bottom-8 left-0 right-0 flex justify-center">
      <button
        onclick="handleNextQuestion()"
        class="btn-primary"
      >
        ${quizState.currentQuestionIndex === quizState.questions.length - 1 ? '🏁 Ver Resultado' : '➜ Próxima Questão'}
      </button>
    </div>
  ` : '';

  container.innerHTML = `
    <div class="min-h-screen bg-gradient-to-br from-white to-gray-50 p-4">
      <div class="max-w-2xl mx-auto">
        <div class="mb-8">
          <div class="progress-bar-container">
            <div class="progress-bar-fill" style="width: ${progressPercentage}%"></div>
          </div>
          <p class="text-sm text-gray-600 font-semibold">
            Questão ${quizState.currentQuestionIndex + 1} de ${quizState.questions.length}
          </p>
        </div>

        <div class="mb-10">
          <h2 class="text-3xl font-bold text-[#001f3f] leading-tight">
            ${question.question}
          </h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          ${answersHTML}
        </div>

        ${feedbackHTML}

        <div class="alert alert-info text-center">
          <p class="text-sm">
            <span class="font-semibold text-[#001f3f]">${quizState.playerName}</span> • 
            <span class="ml-2 font-semibold text-[#ff6b35]">
              ${Math.round(progressPercentage)}% concluído
            </span>
          </p>
        </div>
      </div>
    </div>

    ${nextButtonHTML}
  `;
}

function renderResultPage() {
  const container = document.getElementById('app');
  const percentage = Math.round((quizState.score / quizState.questions.length) * 100);

  let leaderboard = JSON.parse(localStorage.getItem('quiz_leaderboard') || '[]');
  leaderboard.push({
    name: quizState.playerName,
    score: quizState.score,
    date: new Date().toLocaleDateString('pt-BR'),
  });
  leaderboard = leaderboard.sort((a, b) => b.score - a.score).slice(0, 10);
  localStorage.setItem('quiz_leaderboard', JSON.stringify(leaderboard));

  const getPerformanceMessage = () => {
    if (percentage === 100) return 'Perfeito! Você é um gênio! 🧠';
    if (percentage >= 80) return 'Excelente desempenho! 🌟';
    if (percentage >= 60) return 'Muito bom! Você se saiu bem! 👍';
    if (percentage >= 40) return 'Bom esforço! Continue praticando! 💪';
    return 'Não desista! Tente novamente! 🚀';
  };

  const getPerformanceColor = () => {
    if (percentage >= 80) return 'from-green-500 to-emerald-600';
    if (percentage >= 60) return 'from-blue-500 to-cyan-600';
    if (percentage >= 40) return 'from-yellow-500 to-orange-600';
    return 'from-red-500 to-pink-600';
  };

  const leaderboardHTML = leaderboard.map((entry, index) => `
    <div class="flex items-center justify-between p-3 rounded-lg ${
      entry.name === quizState.playerName
        ? 'bg-blue-50 border-2 border-[#001f3f]'
        : 'bg-gray-50'
    }">
      <div class="flex items-center gap-3">
        <span class="text-lg font-bold text-[#ff6b35] w-8">#${index + 1}</span>
        <div>
          <p class="font-semibold text-gray-800">${entry.name}</p>
          <p class="text-xs text-gray-500">${entry.date}</p>
        </div>
      </div>
      <span class="text-lg font-bold text-[#001f3f]">${entry.score}</span>
    </div>
  `).join('');

  container.innerHTML = `
    <div class="min-h-screen bg-gradient-to-br from-white to-gray-50 p-4">
      <div class="max-w-2xl mx-auto">
        <div class="mb-12">
          <div class="progress-bar-container">
            <div class="progress-bar-fill" style="width: 100%"></div>
          </div>
          <p class="text-sm text-gray-600 font-semibold">Quiz Concluído!</p>
        </div>

        <div class="bg-gradient-to-br ${getPerformanceColor()} rounded-2xl p-8 text-white text-center mb-8 shadow-xl">
          <div class="text-6xl mb-4">🏆</div>
          <h1 class="text-4xl font-bold mb-2">Parabéns!</h1>
          <p class="text-lg opacity-90 mb-6">${getPerformanceMessage()}</p>
          <div class="bg-white/20 backdrop-blur-sm rounded-xl p-6">
            <p class="text-6xl font-bold mb-2">${quizState.score}/${quizState.questions.length}</p>
            <p class="text-xl font-semibold">${percentage}% de acertos</p>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-4 mb-8">
          <div class="quiz-card text-center">
            <p class="text-3xl font-bold text-[#001f3f]">${quizState.score}</p>
            <p class="text-sm text-gray-600 mt-2">Corretas</p>
          </div>
          <div class="quiz-card text-center">
            <p class="text-3xl font-bold text-[#ff6b35]">${quizState.questions.length - quizState.score}</p>
            <p class="text-sm text-gray-600 mt-2">Incorretas</p>
          </div>
          <div class="quiz-card text-center">
            <p class="text-3xl font-bold text-blue-600">${percentage}%</p>
            <p class="text-sm text-gray-600 mt-2">Taxa de Acerto</p>
          </div>
        </div>

        <div class="mb-8">
          <h2 class="text-2xl font-bold text-[#001f3f] mb-4">🏆 Ranking Local</h2>
          <div class="quiz-card">
            <div class="space-y-3">
              ${leaderboardHTML}
            </div>
          </div>
        </div>

        <button
          onclick="handlePlayAgain()"
          class="btn-primary w-full"
        >
          🔄 Jogar Novamente
        </button>
      </div>
    </div>
  `;
}

function renderPage() {
  switch (quizState.currentPage) {
    case 'welcome':
      renderWelcomePage();
      break;
    case 'category':
      renderCategoryPage();
      break;
    case 'difficulty':
      renderDifficultyPage();
      break;
    case 'quiz':
      renderQuizPage();
      break;
    case 'result':
      renderResultPage();
      break;
  }
}

function handleStartQuiz() {
  const nameInput = document.getElementById('playerNameInput');
  const name = nameInput.value.trim();

  if (!name) {
    showNotification('Por favor, digite seu nome!', 'warning');
    nameInput.focus();
    return;
  }

  setPlayerName(name);
  quizState.currentPage = 'category';
  renderPage();
}

function handleSelectCategory(categoryId) {
  selectCategory(categoryId);
  quizState.currentPage = 'difficulty';
  renderPage();
}

async function handleSelectDifficulty(difficulty) {
  selectDifficulty(difficulty);
  quizState.currentPage = 'quiz';
  renderPage();

  try {
    const questions = await fetchQuizQuestions(
      quizState.selectedCategory,
      difficulty,
      5
    );
    loadQuestions(questions);
    renderPage();
  } catch (error) {
    console.error('Erro ao carregar questões:', error);
    quizState.currentPage = 'difficulty';
    renderPage();
  }
}

function handleAnswerClick(index, isCorrect) {
  if (quizState.isAnswered || quizState.isLoading) return;

  quizState.selectedAnswerIndex = index;
  answerQuestion(isCorrect);
  renderPage();
}

function handleNextQuestion() {
  nextQuestion();

  if (quizState.isFinished) {
    quizState.currentPage = 'result';
  }

  renderPage();
}

function handlePlayAgain() {
  resetQuiz();
  quizState.currentPage = 'category';
  renderPage();
}

function handleBack(page) {
  quizState.currentPage = page;
  renderPage();
}

document.addEventListener('DOMContentLoaded', () => {
  renderPage();
  console.log('✓ Quiz Interativo carregado com sucesso!');
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && quizState.currentPage !== 'welcome') {
    handleBack('welcome');
  }
});