// ---------- 1. YOUR RESULTS (rename these!) ----------
// Add or remove letters as needed. Every letter used in section 2 must exist here.
const results = {
  A: "67",
  B: "420",
  C: "69",
  D: "222",
  E: "11",
  F: "50",
  G: "88",
};

// ---------- 2. WHICH RESULT EACH ANSWER POINTS TO ----------
// Format: button id -> result letter. Change these to match how you want scoring to work.
const answerPoints = {
  q1a1: "A", q1a2: "B", q1a3: "C", q1a4: "E",
  q2a1: "A", q2a2: "B", q2a3: "C", q2a4: "D",
  q3a1: "E", q3a2: "B",
  q4a1: "A", q4a2: "B", q4a3: "E", q4a4: "D",
  q5a1: "A", q5a2: "E", q5a3: "C", q5a4: "D",
  q6a1: "E", q6a2: "B", q6a3: "C", q6a4: "D",
  q7a1: "E", q7a2: "B", q7a3: "C", q7a4: "D",
};

// ---------- 3. QUIZ LOGIC (you shouldn't need to edit below) ----------
let scores = {};
let answered = 0;
const apiBaseUrl = (window.QUIZ_API_BASE_URL || "").replace(/\/+$/, "");

const questions = document.querySelectorAll(".question");
const resultEl = document.getElementById("result");
const restartBtn = document.getElementById("restart");
const playerNameInput = document.getElementById("player-name");
const scoreSaveStatus = document.getElementById("score-save-status");
const scoreAttemptId = window.crypto && typeof window.crypto.randomUUID === "function"
  ? window.crypto.randomUUID()
  : `attempt-${Date.now()}-${Math.random().toString(36).slice(2)}`;

function resetScores() {
  scores = {};
  for (const key in results) {
    scores[key] = 0;
  }
  answered = 0;
  localStorage.removeItem("gaytattooResult");
  localStorage.removeItem("gaytattooName");
}
resetScores();

playerNameInput.addEventListener("change", function () {
  if (answered === questions.length) {
    showResult();
  }
});

// Give every answer button a click listener, whatever buttons exist in the HTML.
questions.forEach(function (question) {
  const buttons = question.querySelectorAll("button");

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      const previousButton = question.querySelector("button.is-selected");
      if (previousButton === button) {
        return;
      }

      if (previousButton) {
        const previousKey = answerPoints[previousButton.id];
        if (previousKey) {
          scores[previousKey] -= 1;
        }
      } else {
        answered += 1;
      }

      const key = answerPoints[button.id];
      if (key) {
        scores[key] += 1;
      }

      buttons.forEach(function (answerButton) {
        answerButton.classList.remove("is-selected");
      });
      button.classList.add("is-selected");

      // Show the result once every question has been answered.
      if (answered === questions.length) {
        showResult();
      }
    });
  });
});

function showResult() {
  const playerName = playerNameInput.value.trim();
  if (!playerName) {
    scoreSaveStatus.textContent = "Enter your name to save your score.";
    playerNameInput.focus();
    return;
  }

  let best = 0;
  for (const key in scores) {
    if (scores[key] > best) {
      best = scores[key];
    }
  }
  const winners = Object.keys(scores).filter(function (key) {
    return scores[key] === best;
  });
  const winner = winners[Math.floor(Math.random() * winners.length)];
  const text = results[winner];

  localStorage.setItem("gaytattooResult", text);
  localStorage.setItem("gaytattooName", playerName);
  scoreSaveStatus.textContent = "Saving your score...";
  saveScoreToDatabase(text, playerName, best);
  if (resultEl) {
    resultEl.textContent = "Your gaytattoo score is... " + text;
  }
}

function saveScoreToDatabase(score, playerName, points) {
  const answers = Array.from(questions).map(function (question) {
    return question.querySelector("button.is-selected")?.id;
  });

  if (answers.some(function (answer) { return !answer; })) return;
  if (window.location.protocol === "file:") {
    console.warn("Open the quiz at http://localhost:4500/quiz/quiz.html to save scores to MongoDB.");
    return;
  }

  fetch(`${apiBaseUrl}/api/scores/${encodeURIComponent(scoreAttemptId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: playerName, score: score, points: points, answers: answers }),
    keepalive: true
  }).then(function (response) {
    if (!response.ok) throw new Error(`Score save failed (${response.status})`);
    scoreSaveStatus.textContent = "Score saved.";
  }).catch(function (error) {
    scoreSaveStatus.textContent = "Score could not be saved. Check api-config.js, the server, and MongoDB connection.";
    console.error("Could not save quiz score to MongoDB:", error);
  });
}

if (restartBtn) {
  restartBtn.addEventListener("click", function () {
    resetScores();
    if (resultEl) {
      resultEl.textContent = "Your gaytattoo score is...";
    }
    document.querySelectorAll(".question button").forEach(function (button) {
      button.disabled = false;
      button.classList.remove("is-selected");
    });
  });
}