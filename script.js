const ask = document.querySelector("#ask");
const idea = document.querySelector("#idea");
const summarize = document.querySelector("#summarize");
const explain = document.querySelector("#explain");
const define = document.querySelector("#define");
const clearChatBtn = document.querySelector("#clearChat");

const inputBox = document.querySelector("#inputBox");
const outputBox = document.querySelector("#outputBox");
const errorBox = document.querySelector("#errorBox");
const charCount = document.querySelector("#charCount");
const welcomeScreen = document.querySelector("#welcomeScreen");

// Action Buttons
const buttons = [ask, idea, summarize, explain, define].filter(Boolean);

// Constants
const MAX_INPUT_LENGTH = 500;
const REQUEST_TIMEOUT = 10000;

const GEMINI_API_KEY = window.GEMINI_API_KEY?.trim();


const GEMINI_API_URL = GEMINI_API_KEY
  ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`
  : "";

// SVG Avatars & Icons
const USER_AVATAR_SVG = `<div class="avatar user-avatar">U</div>`;
const AI_AVATAR_SVG = `<div class="avatar ai-avatar">
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a10 10 0 1 0 10 10H12V2z"/><path d="M12 12L2.5 4.5"/><path d="M12 12v10"/></svg>
</div>`;

const COPY_ICON_SVG = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
const CHECK_ICON_SVG = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

// Show Error Toast
function showError(message) {
  if (!message) {
    errorBox.className = "error-toast";
    errorBox.innerHTML = "";
    return;
  }
  errorBox.className = "error-toast active";
  errorBox.innerHTML = `
    <span>${message}</span>
    <button style="background:transparent;border:none;color:inherit;cursor:pointer;font-size:1.1rem;line-height:1;" onclick="showError('')">&times;</button>
  `;
}

// Loading State
function setLoading(state) {
  buttons.forEach((btn) => {
    btn.disabled = state;
    btn.setAttribute("aria-busy", state);
  });
}

// Auto Scroll
function scrollToBottom() {
  outputBox.scrollTop = outputBox.scrollHeight;
}

// Hide Welcome Screen
function checkWelcomeScreen() {
  if (welcomeScreen && welcomeScreen.parentNode) {
    welcomeScreen.style.display = "none";
  }
}

// Update Character Count
function updateCharCount() {
  const len = inputBox.value.length;
  charCount.textContent = `${len} / ${MAX_INPUT_LENGTH}`;
  if (len >= 450) {
    charCount.classList.add("near-limit");
  } else {
    charCount.classList.remove("near-limit");
  }
}

// Create Structured Chat Message
function createMessage(text, type, isLoading = false) {
  checkWelcomeScreen();

  const msgRow = document.createElement("div");
  const isUser = type === "user-msg";

  msgRow.className = `msg-row ${isUser ? "user-msg-row" : "ai-msg-row"}`;

  const avatarHTML = isUser ? USER_AVATAR_SVG : AI_AVATAR_SVG;

  let bodyHTML = "";

  if (isLoading) {
    bodyHTML = `
      <div class="msg-wrapper">
        <div class="msg-bubble">
          <div class="typing-dots">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </div>
        </div>
      </div>
    `;
  } else {
    bodyHTML = `
      <div class="msg-wrapper">
        <div class="msg-bubble">${escapeHTML(text)}</div>
        ${
          !isUser
            ? `<div class="msg-actions">
                <button class="copy-btn" title="Copy text">
                  ${COPY_ICON_SVG}
                  <span>Copy</span>
                </button>
               </div>`
            : ""
        }
      </div>
    `;
  }

  msgRow.innerHTML = avatarHTML + bodyHTML;

  // Add Copy Event Listener if AI message
  if (!isUser && !isLoading) {
    const copyBtn = msgRow.querySelector(".copy-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(text).then(() => {
          copyBtn.innerHTML = `${CHECK_ICON_SVG} <span>Copied!</span>`;
          setTimeout(() => {
            copyBtn.innerHTML = `${COPY_ICON_SVG} <span>Copy</span>`;
          }, 2000);
        });
      });
    }
  }

  outputBox.append(msgRow);
  scrollToBottom();

  return msgRow;
}

// Simple HTML Escape helper
function escapeHTML(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Gemini API Call
async function apiAns(text) {
  if (!GEMINI_API_KEY) {
    throw new Error(
      "Gemini API key is missing. Set window.GEMINI_API_KEY before loading this script.",
    );
  }

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT);

  try {
    const response = await fetch(GEMINI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text }],
          },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      switch (response.status) {
        case 400:
          throw new Error(data.error?.message || "Invalid request formatting.");
        case 401:
          throw new Error("Invalid API key provided.");
        case 403:
          throw new Error("Access denied.");
        case 429:
          throw new Error("Too many requests. Please wait a moment.");
        case 500:
          throw new Error("Gemini server is currently unavailable.");
        default:
          throw new Error(
            data.error?.message || "Something went wrong fetching Gemini.",
          );
      }
    }

    const answer = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!answer) {
      throw new Error("No response received from Gemini.");
    }

    return answer;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Request timed out. Please try again.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

// Handle Prompt Execution
async function handlePrompt(userText, promptText) {
  if (!userText.trim()) {
    showError("Please enter a question or topic.");
    return;
  }

  if (userText.length > MAX_INPUT_LENGTH) {
    showError(`Input cannot exceed ${MAX_INPUT_LENGTH} characters.`);
    return;
  }

  showError("");
  setLoading(true);

  // Render User Message
  createMessage(userText, "user-msg");

  inputBox.value = "";
  updateCharCount();

  let loadingMsg;

  try {
    // Render Loading Indicator Row
    loadingMsg = createMessage("", "ai-msg", true);

    const answer = await apiAns(promptText);

    // Remove loading row and render actual answer
    loadingMsg.remove();
    createMessage(answer, "ai-msg");
  } catch (error) {
    loadingMsg?.remove();
    showError(error.message);
    console.error(error);
  } finally {
    setLoading(false);
  }
}

// Event Listeners

// Ask Button Click
ask?.addEventListener("click", () => {
  const text = inputBox.value.trim();
  handlePrompt(text, text);
});

// Explain a Concept Button Click
explain?.addEventListener("click", () => {
  const text = inputBox.value.trim();
  handlePrompt(
    text || "Explain a concept",
    `Explain the following concept in clear, simple terms:\n\n${text || "Quantum computing"}`,
  );
});

// Summarize Button Click
summarize?.addEventListener("click", () => {
  const text = inputBox.value.trim();
  handlePrompt(
    text || "Summarize text",
    `Summarize the following text in simple, clear points:\n\n${text || "Provide a summary"}`,
  );
});

// Idea Button Click
idea?.addEventListener("click", () => {
  const text = inputBox.value.trim();
  handlePrompt(
    text || "Spark ideas",
    `Generate 5 creative, practical ideas for:\n\n${text || "Tech startup ideas"}`,
  );
});

// Define Terms Button Click
define?.addEventListener("click", () => {
  const text = inputBox.value.trim();
  handlePrompt(
    text || "Define terms",
    `Provide clear definitions and key benefits for:\n\n${text || "Artificial Intelligence"}`,
  );
});

// Input Event for Character Count
inputBox.addEventListener("input", updateCharCount);

// Enter Key Listener
inputBox.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    if (!ask.disabled) {
      ask.click();
    }
  }
});

// Feature Cards Listener (Welcome Screen)
document.querySelectorAll(".feature-card").forEach((card) => {
  card.addEventListener("click", () => {
    const prompt = card.getAttribute("data-prompt");
    if (prompt) {
      inputBox.value = prompt;
      updateCharCount();
      ask.click();
    }
  });
});

// Clear Chat Listener
if (clearChatBtn) {
  clearChatBtn.addEventListener("click", () => {
    outputBox.innerHTML = "";
    if (welcomeScreen) {
      welcomeScreen.style.display = "block";
      outputBox.appendChild(welcomeScreen);
    }
    showError("");
  });
}
