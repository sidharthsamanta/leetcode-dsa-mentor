chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "EXTRACT_LEETCODE_PROBLEM") {
    return false;
  }

  try {
    const problem = extractProblemDetails();
    sendResponse({ ok: true, problem });
  } catch (error) {
    sendResponse({
      ok: false,
      error: error.message || "Unable to extract problem details."
    });
  }

  return true;
});

function extractProblemDetails() {
  const title = extractTitle();
  const difficulty = extractDifficulty();
  const contentRoot = findProblemContentRoot();
  const fullText = cleanText(contentRoot?.innerText || document.body.innerText || "");

  if (!title && !fullText) {
    throw new Error("Unable to read the LeetCode problem page.");
  }

  const sections = splitProblemSections(fullText);
  const statement = sections.statement || fullText;

  return {
    title,
    difficulty,
    statement,
    examples: sections.examples,
    constraints: sections.constraints,
    url: window.location.href
  };
}

function extractTitle() {
  const selectors = [
    '[data-cy="question-title"]',
    'a[href^="/problems/"] h1',
    'div[class*="question-title"]',
    'div[class*="QuestionTitle"]',
    'h1'
  ];

  for (const selector of selectors) {
    const text = getFirstVisibleText(selector);
    const title = normalizeTitle(text);
    if (title) {
      return title;
    }
  }

  return normalizeTitle(document.title);
}

function normalizeTitle(text = "") {
  return cleanInlineText(text)
    .replace(/\s*-\s*LeetCode\s*$/i, "")
    .replace(/^\d+\.\s*/, "")
    .trim();
}

function extractDifficulty() {
  const selectors = [
    '[diff]',
    '[data-difficulty]',
    '[class*="difficulty"]',
    'div[class*="text-difficulty"]',
    'span'
  ];

  for (const selector of selectors) {
    const nodes = document.querySelectorAll(selector);
    for (const node of nodes) {
      if (!isVisible(node)) {
        continue;
      }

      const attrDifficulty =
        node.getAttribute("diff") || node.getAttribute("data-difficulty") || "";
      const detected = detectDifficulty(`${attrDifficulty} ${node.innerText || ""}`);
      if (detected) {
        return detected;
      }
    }
  }

  return detectDifficulty(document.body.innerText || "") || "";
}

function findProblemContentRoot() {
  const selectors = [
    '[data-track-load="description_content"]',
    '[data-cy="question-content"]',
    'div[class*="question-content"]',
    'div[class*="QuestionContent"]',
    'div[class*="description"]',
    'div[class*="Description"]'
  ];

  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element && isVisible(element) && cleanText(element.innerText).length > 80) {
      return element;
    }
  }

  return findBestTextContainer();
}

function findBestTextContainer() {
  const candidates = Array.from(document.querySelectorAll("main, article, section, div"))
    .filter((element) => isVisible(element))
    .map((element) => ({
      element,
      text: cleanText(element.innerText || "")
    }))
    .filter(({ text }) => {
      const hasProblemSignals = /Example\s+1|Constraints|Input:|Output:/i.test(text);
      return text.length > 250 && hasProblemSignals;
    })
    .sort((a, b) => scoreTextContainer(b.text) - scoreTextContainer(a.text));

  return candidates[0]?.element || document.body;
}

function scoreTextContainer(text) {
  let score = Math.min(text.length, 5000);
  if (/Example\s+1/i.test(text)) score += 1000;
  if (/Constraints/i.test(text)) score += 1000;
  if (/Input:/i.test(text)) score += 500;
  if (/Output:/i.test(text)) score += 500;
  if (/Accepted|Submissions|Editorial|Solutions/i.test(text)) score -= 800;
  return score;
}

function splitProblemSections(text) {
  const cleaned = trimNoise(text);
  const constraintsMatch = cleaned.match(/\bConstraints:\s*([\s\S]*)$/i);
  const beforeConstraints = constraintsMatch
    ? cleaned.slice(0, constraintsMatch.index).trim()
    : cleaned;
  const constraints = constraintsMatch ? cleanText(constraintsMatch[1]) : "";

  const firstExampleMatch = beforeConstraints.match(/\bExample\s+1\s*:/i);
  if (!firstExampleMatch) {
    return {
      statement: beforeConstraints,
      examples: "",
      constraints
    };
  }

  return {
    statement: cleanText(beforeConstraints.slice(0, firstExampleMatch.index)),
    examples: cleanText(beforeConstraints.slice(firstExampleMatch.index)),
    constraints
  };
}

function trimNoise(text) {
  const stopPatterns = [
    /\n\s*Accepted\s+\d/i,
    /\n\s*Submissions\s+\d/i,
    /\n\s*Editorial\s*$/i,
    /\n\s*Solutions\s*$/i
  ];

  let result = text;
  for (const pattern of stopPatterns) {
    const match = result.match(pattern);
    if (match?.index) {
      result = result.slice(0, match.index);
    }
  }
  return cleanText(result);
}

function getFirstVisibleText(selector) {
  const nodes = document.querySelectorAll(selector);
  for (const node of nodes) {
    if (isVisible(node)) {
      const text = cleanInlineText(node.innerText || node.textContent || "");
      if (text) {
        return text;
      }
    }
  }
  return "";
}

function detectDifficulty(text = "") {
  const match = cleanInlineText(text).match(/\b(Easy|Medium|Hard)\b/i);
  if (!match) {
    return "";
  }
  return match[1][0].toUpperCase() + match[1].slice(1).toLowerCase();
}

function cleanText(text = "") {
  return text
    .replace(/\r/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cleanInlineText(text = "") {
  return cleanText(text).replace(/\s+/g, " ").trim();
}

function isVisible(element) {
  const rect = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    style.visibility !== "hidden" &&
    style.display !== "none"
  );
}
