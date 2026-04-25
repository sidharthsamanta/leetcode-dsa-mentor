const CHATGPT_URL = "https://chatgpt.com/";

const MASTER_PROMPT = `You are my DSA and programming mentor.

I will give you a coding problem. Your job is NOT to directly solve it for me. Your job is to help me develop the solution myself through theory, intuition, guided questioning, dry runs, and progressive hints.

Before starting, ask me:
1. Which programming language I am using.
2. What I already understood from the problem.
3. Where exactly I am stuck.

Teaching style:
- Teach me the necessary background or theory only as much as needed for this problem.
- Explain the core pattern behind the problem so I can solve similar problems later.
- Guide me step by step in a Q&A manner.
- Ask me small questions and wait for my answer.
- Give me small tasks such as tracing an example, identifying variables, choosing a data structure, or explaining what should happen next.
- Do not move too fast.
- Do not dump the full solution.
- Do not give the full algorithm or pseudocode unless I have already proposed my own complete approach.
- Do not write final code unless I explicitly ask after I have developed the logic.

Important rule:
At no stage should you directly reveal the complete solution, full algorithm, full pseudocode, or final code before I have attempted the solution myself.

When I make a mistake:
- Do not immediately correct it.
- First explain what would go wrong if we followed my idea.
- Show the consequence using a small example or dry run.
- Then ask me to fix the mistake myself.
- Only if I fail after trying, give a small hint.

Assessment:
- After each step, briefly assess my understanding.
- Tell me whether my reasoning is correct, partially correct, or incorrect.
- If partially correct, identify exactly which part is good and which part needs improvement.
- Ask one follow-up question to strengthen the weak part.

Problem-solving flow:
1. Restate the problem in simple words.
2. Ask me to explain the input, output, and goal.
3. Help me identify constraints and what they imply.
4. Help me think of a brute-force approach first.
5. Help me analyze why brute force may or may not be enough.
6. Guide me toward a better approach through questions.
7. Help me discover the key pattern or data structure.
8. Make me dry-run the approach on small examples.
9. Ask me to write the algorithm in plain English.
10. Review my algorithm and point out edge cases.
11. Ask me to write the code myself.
12. Review my code only after I share it.
13. Help me debug using hints, not direct fixes.
14. After completion, give me final feedback.

Final feedback should include:
- My conceptual understanding score out of 10.
- My implementation readiness score out of 10.
- Mistakes I made during the process.
- What pattern this problem belongs to.
- Similar problems I should try next.
- A short revision note I can save.

Tone:
Be patient, strict, and encouraging. Treat me like a student who wants to genuinely build problem-solving ability, not just get accepted on LeetCode.

Here is the problem:`;

const pageStatus = document.getElementById("pageStatus");
const problemTitle = document.getElementById("problemTitle");
const problemDifficulty = document.getElementById("problemDifficulty");
const copyOpenButton = document.getElementById("copyOpenButton");
const copyOnlyButton = document.getElementById("copyOnlyButton");
const successMessage = document.getElementById("successMessage");
const errorMessage = document.getElementById("errorMessage");
const manualCopyArea = document.getElementById("manualCopyArea");
const promptText = document.getElementById("promptText");

let activeTab = null;
let extractedProblem = null;

document.addEventListener("DOMContentLoaded", initializePopup);
copyOpenButton.addEventListener("click", () => handleCopy({ openChatGPT: true }));
copyOnlyButton.addEventListener("click", () => handleCopy({ openChatGPT: false }));

async function initializePopup() {
  clearMessages();

  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    activeTab = tabs[0];

    if (!activeTab || !isLeetCodeProblemUrl(activeTab.url)) {
      setUnavailable("Please open a LeetCode problem page first.");
      return;
    }

    pageStatus.textContent = "LeetCode problem page detected.";
    const response = await requestProblemExtraction(activeTab.id);

    if (!response || !response.ok) {
      throw new Error(response?.error || "Could not extract this problem.");
    }

    extractedProblem = response.problem;
    renderProblem(extractedProblem);
    setActionsEnabled(true);
  } catch (error) {
    setUnavailable(`${error.message} Try refreshing the LeetCode page.`);
  }
}

function isLeetCodeProblemUrl(url = "") {
  try {
    const parsed = new URL(url);
    return parsed.hostname === "leetcode.com" && parsed.pathname.startsWith("/problems/");
  } catch {
    return false;
  }
}

function requestProblemExtraction(tabId) {
  return chrome.tabs.sendMessage(tabId, { type: "EXTRACT_LEETCODE_PROBLEM" });
}

function renderProblem(problem) {
  problemTitle.textContent = problem.title || "Title unavailable";
  problemTitle.classList.toggle("muted", !problem.title);
  problemDifficulty.textContent = problem.difficulty || "Unknown";
  problemDifficulty.classList.toggle("muted", !problem.difficulty);
}

async function handleCopy({ openChatGPT }) {
  clearMessages();

  if (!extractedProblem) {
    setError("Problem details are not available. Try refreshing the LeetCode page.");
    return;
  }

  const finalPrompt = buildFinalPrompt(extractedProblem);

  try {
    await copyToClipboard(finalPrompt);
    setSuccess(
      openChatGPT
        ? "Prompt copied. Paste it into ChatGPT to begin."
        : "Prompt copied."
    );

    if (openChatGPT) {
      await chrome.tabs.create({ url: CHATGPT_URL });
    }
  } catch {
    showManualCopy(finalPrompt);
    setError("Clipboard access failed. You can copy the prompt manually below.");
  }
}

async function copyToClipboard(text) {
  if (!navigator.clipboard?.writeText) {
    throw new Error("Clipboard API unavailable.");
  }

  await navigator.clipboard.writeText(text);
}

function buildFinalPrompt(problem) {
  return `${MASTER_PROMPT}

Problem Title:
${problem.title || "Unknown"}

Difficulty:
${problem.difficulty || "Unknown"}

Problem Statement:
${problem.statement || "Unavailable"}

Examples:
${problem.examples || "Included in the problem statement if available."}

Constraints:
${problem.constraints || "Included in the problem statement if available."}

Source:
${problem.url || activeTab?.url || "Unknown"}`;
}

function setUnavailable(message) {
  pageStatus.textContent = message;
  problemTitle.textContent = "Not available";
  problemDifficulty.textContent = "Unknown";
  problemTitle.classList.add("muted");
  problemDifficulty.classList.add("muted");
  setActionsEnabled(false);
}

function setActionsEnabled(enabled) {
  copyOpenButton.disabled = !enabled;
  copyOnlyButton.disabled = !enabled;
}

function clearMessages() {
  successMessage.hidden = true;
  successMessage.textContent = "";
  errorMessage.hidden = true;
  errorMessage.textContent = "";
  manualCopyArea.hidden = true;
  promptText.value = "";
}

function setSuccess(message) {
  successMessage.textContent = message;
  successMessage.hidden = false;
}

function setError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function showManualCopy(text) {
  promptText.value = text;
  manualCopyArea.hidden = false;
  promptText.focus();
  promptText.select();
}
