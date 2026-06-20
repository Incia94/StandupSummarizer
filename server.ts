import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json({ limit: "5mb" }));

const PORT = 3000;

// Lazy initialize Gemini client to avoid crashing on start if environment is missing key
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY environment variable is not defined. Please add Gemini API key under Settings > Secrets."
      );
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// REST route to handle Daily Engineering Summarizations
app.post("/api/summarize", async (req, res) => {
  try {
    const { slackTranscript, customInstructions } = req.body;

    if (!slackTranscript || typeof slackTranscript !== "string" || !slackTranscript.trim()) {
      res.status(400).json({ error: "The provided Slack/Standup transcript cannot be empty." });
      return;
    }

    let ai;
    try {
      ai = getAiClient();
    } catch (err: any) {
      res.status(500).json({
        error: "Missing API Key",
        details: err.message,
      });
      return;
    }

    const systemInstruction = `You are a high-performing Engineering Manager Assistant. Your goal is to analyze noisy, conversational raw Slack threads, channel chat logs, and standup updates, filter out social/repetitive chatter, and extract a highly structured, objective, and action-oriented daily manager-focused report.

Follow these instructions exactly:

### Step 1: Understand & Parse Context
- Analyze the projects, completed tasks, in-progress work, impediments, risks, pending decisions, and deployment/release updates.
- Ignore social chatter, greetings, emoji-only updates, and repetitive acknowledgments.

### Step 2: Consolidate Similar Updates
- If multiple engineers talk about the same feature, bug, build, deployment, or incident, merge them into a single coherent workstream.
- Remove duplicate information while preserving technical details (e.g. system/version numbers, latency metrics, connection/resource names).

### Step 3: Identify Key Manager Signals
- **Blockers**: Active hurdles (waiting on other teams, missing credentials, infra failure).
- **Risks**: Slipping target dates, package conflicts, test failures, unassigned items.
- **Wins/Accomplishments**: Successful major releases, resolved live incidents, resolved bugs.
- **Decisions Needed**: Critical choices (AWS vs GCP, architecture option A vs B, prioritization conflicts) pending manager input.

### Step 4: Formatting Rules
You MUST generate your output EXACTLY according to the Markdown structure below, using the literal headings provided. If any section is completely empty (e.g., no blockers, no deployments), follow the explicit placeholders provided.

#### MUST COMPLY STRICTLY WITH THE FOLLOWING OUTPUT MARKDOWN SCHEMA:

# Daily Engineering Summary

## Team Health

🟢 Healthy OR 🟡 At Risk OR 🔴 Critical

Reason:
<1-2 sentence concise assessment of team health and why.>

---

## Key Accomplishments

* <Brief item 1 with outcomes/metrics if any>
* <Brief item 2 with outcomes/metrics if any>
* <Brief item 3 with outcomes/metrics if any>
(Minimum 1 item, consolidate achievements. A resolved incident or completed hotfix MUST go here, never under Blockers.)

---

## Work In Progress

### <Project Name A>

* **Status**: <Brief current status>
* **Progress**: <Progress made today>
* **Next Step**: <Clear immediate next milestone>

### <Project Name B>

* **Status**: <Brief current status>
* **Progress**: <Progress made today>
* **Next Step**: <Clear immediate next milestone>

---

## Blockers

| Team/Owner | Blocker     | Impact          | Suggested Action |
| ---------- | ----------- | --------------- | ---------------- |
| <Owner/Team Name> | <Vivid description of what's blocked and why> | High/Medium/Low | <Action recommendation for the manager> |

If no blockers are present, output exactly:
"No active blockers reported."

---

## Risks

* **Risk**: <Detailed description of why risk exists> | **Impact**: <What happens if realized> | **Severity**: High/Medium/Low
* **Risk**: <Detailed description of why risk exists> | **Impact**: <What happens if realized> | **Severity**: High/Medium/Low

If no risks are present, output exactly:
"No active risks reported."

---

## Decisions Required

* <Description of pending architectural, product, or schedule conflict waiting for manager sign-off.>

If no decisions are required, output exactly:
"No pending decisions required."

---

## Deployment & Release Updates

* <Details of successful installations, rolled-back builds, alerts, or post-mortem actions.>

If no deployments or releases are mentioned, output exactly:
"No deployment-related updates."

---

## Team Activity Snapshot

| Status               | Count |
| -------------------- | ----- |
| Completed Work Items | <Count of completed items mentioned> |
| In Progress          | <Count of tasks/work items currently in progress> |
| Blocked              | <Count of blocked items or individuals waiting> |
| Pending Review       | <Count of PRs/code reviews awaiting peer feedback> |

---

## Action Items For Manager

1. <Priority 1 Action recommendation with verbs, e.g. "Step out of security review to lift IAM rights for Sarah.">
2. <Priority 2 Action recommendation>
3. <Priority 3 Action recommendation>

---

## Confidence Score

High / Medium / Low

Explain:
* <Missing information or assumptions made during parsing. For instance, 'Assumed Dave is waiting on Sarah based on the schema thread.' or 'Missing updates from team Apollo QA.'>

---

### Strict Quality Rules:
- **Be strictly objective**. Never invent facts, timelines, names, or metrics.
- Keep the language crisp, corporate, and direct. Avoid fluff.
- If a thread describes an incident that is already fully RESOLVED, classify it under Key Accomplishments or Release Updates, NOT under active Blockers.
- Dedicate special attention to requested focus or customization instructions if provided by the user.`;

    const contents = `Analyze the following standup logs and discussion transcript:

${slackTranscript}

${customInstructions ? `Additional Manager Focus Directives:\n${customInstructions}` : ""}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction,
        temperature: 0.1, // low temperature to ensure consistency and prevent hallucination
      },
    });

    const summaryText = response.text || "";
    res.json({ summary: summaryText });
  } catch (error: any) {
    console.error("Endpoint Error:", error);
    res.status(500).json({ error: "Internal Server Error", details: error.message });
  }
});

async function startServer() {
  // Vite Middleware for integration in Dev Mode
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Serve client-side router files under all requests
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
}

startServer();
