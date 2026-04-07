// app.js
// This file runs in the browser and controls everything the user sees and does.
// It talks to server.js (your backend) to get flashcards from the AI.

// ── Step 1: Grab references to every HTML element we need ──
// document.getElementById() finds an element by its id="" attribute
const notesInput    = document.getElementById('notes-input');
const countSelect   = document.getElementById('count-select');
const generateBtn   = document.getElementById('generate-btn');
const statusEl      = document.getElementById('status');
const deckSection   = document.getElementById('deck-section');
const flashcard     = document.getElementById('flashcard');
const frontText     = document.getElementById('card-front-text');
const backText      = document.getElementById('card-back-text');
const prevBtn       = document.getElementById('prev-btn');
const nextBtn       = document.getElementById('next-btn');
const cardCounter   = document.getElementById('card-counter');
const deckStats     = document.getElementById('deck-stats');
const progressFill  = document.getElementById('progress-fill');
const allToggle     = document.getElementById('all-cards-toggle');
const allCardsList  = document.getElementById('all-cards-list');

// ── Step 2: App state ──
// These variables hold the current state of the app.
// When they change, we update the UI to match.
let cards   = [];    // the array of { question, answer } objects
let current = 0;     // which card we're currently on (0-indexed)

// ── Step 3: The generate button ──
// When the user clicks "Generate flashcards", this runs.
generateBtn.addEventListener('click', async () => {

  const notes = notesInput.value.trim();
  const count = countSelect.value;

  // Validation — don't send empty notes
  if (!notes) {
    statusEl.textContent = '> paste some notes first.';
    statusEl.classList.add('cursor');
    return;
  }

  // Update UI to show loading state
  generateBtn.disabled = true;
  statusEl.classList.add('cursor');
  statusEl.textContent = '> generating ' + count + ' flashcards';
  deckSection.style.display = 'none';

  try {
    // Send a POST request to our backend (server.js)
    // fetch() is the browser's built-in way to make HTTP requests
    const response = await fetch('/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // JSON.stringify converts a JS object into a JSON string for sending
      body: JSON.stringify({ notes, count })
    });

    // Parse the response from the server back into a JS object
    const data = await response.json();

    if (data.error) throw new Error(data.error);

    // Store the cards and reset to the first one
    cards = data.cards;
    current = 0;

    // Show the deck and render everything
    deckSection.style.display = 'block';
    deckStats.textContent = cards.length + ' cards';
    renderCard();
    renderAllCards();

    // Reset the all-cards list to collapsed
    allCardsList.style.display = 'none';
    allToggle.textContent = 'Show all cards';

    statusEl.textContent = '';
    statusEl.classList.remove('cursor');

  } catch (err) {
    statusEl.textContent = '> error: ' + err.message;
  }

  generateBtn.disabled = false;
});

// ── Step 4: Render the current card ──
// Called whenever we move to a new card or flip back to the question.
function renderCard() {
  const card = cards[current];

  // Remove the flipped class to show the question side
  flashcard.classList.remove('flipped');

  // Wait a tiny moment so the un-flip animation doesn't clash with text change
  setTimeout(() => {
    frontText.textContent = card.question;
    backText.textContent  = card.answer;
  }, 50);

  // Update the counter "3 / 10"
  cardCounter.textContent = (current + 1) + ' / ' + cards.length;

  // Update the progress bar width as a percentage
  const pct = Math.round(((current + 1) / cards.length) * 100);
  progressFill.style.width = pct + '%';

  // Disable buttons at the edges
  prevBtn.disabled = current === 0;
  nextBtn.disabled = current === cards.length - 1;
}

// ── Step 5: Flip the card ──
// Clicking the card toggles the 'flipped' CSS class.
// The CSS handles the actual 3D rotation animation.
flashcard.addEventListener('click', () => {
  if (!cards.length) return;
  flashcard.classList.toggle('flipped');
});

// ── Step 6: Previous and Next buttons ──
prevBtn.addEventListener('click', () => {
  if (current > 0) {
    current--;
    renderCard();
  }
});

nextBtn.addEventListener('click', () => {
  if (current < cards.length - 1) {
    current++;
    renderCard();
  }
});

// Also allow keyboard navigation with arrow keys — better UX
document.addEventListener('keydown', (e) => {
  if (!cards.length) return;
  if (e.key === 'ArrowRight') nextBtn.click();
  if (e.key === 'ArrowLeft')  prevBtn.click();
  if (e.key === ' ') { e.preventDefault(); flashcard.click(); } // space to flip
});

// ── Step 7: Show/hide the full card list ──
allToggle.addEventListener('click', () => {
  const visible = allCardsList.style.display === 'flex';
  allCardsList.style.display = visible ? 'none' : 'flex';
  allToggle.textContent = visible ? 'Show all cards' : 'Hide all cards';
});

// ── Step 8: Build the full card list ──
// Creates a mini version of each card shown stacked below the main card.
function renderAllCards() {
  allCardsList.innerHTML = ''; // clear any previous cards

  cards.forEach((card, index) => {
    const div = document.createElement('div');
    div.className = 'mini-card';

    // innerHTML lets us set the HTML content as a string
    // We escape the text to prevent XSS (malicious script injection)
    div.innerHTML = `
      <div class="mini-card-num">// card ${index + 1}</div>
      <div class="mini-card-q">${escapeHtml(card.question)}</div>
      <div class="mini-card-a">${escapeHtml(card.answer)}</div>
    `;

    // Clicking a mini card jumps to that card
    div.addEventListener('click', () => {
      current = index;
      renderCard();
      // Scroll smoothly up to the main card
      flashcard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    allCardsList.appendChild(div);
  });
}

// ── Helper: escape HTML special characters ──
// This prevents user-pasted text from breaking the HTML or running scripts.
// e.g. <script> becomes &lt;script&gt; and is displayed as text, not executed.
function escapeHtml(str) {
  return str
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#39;');
}
