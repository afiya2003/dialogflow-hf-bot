// index.js (updated for GPT-2 and Dialogflow webhook)
import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();
const app = express();
app.use(express.json());

// Webhook endpoint
app.post("/webhook", async (req, res) => {
  const query = req.body?.queryResult?.queryText ?? req.body?.query ?? "";
  console.log("User said:", query);

  const model = process.env.HF_MODEL || "gpt2";
  const token = process.env.HF_TOKEN;

  if (!token) {
    console.error("HF_TOKEN not set in environment variables");
    return res.json({ fulfillmentText: "Server misconfigured: missing HF_TOKEN." });
  }

  try {
    // AbortController to handle timeouts
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // 30s timeout

    // Hugging Face API call
    const hfRes = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        inputs: query,
        parameters: { max_new_tokens: 50 } // limit response length
      }),
      signal: controller.signal
    });

    clearTimeout(timeout);

    if (!hfRes.ok) {
      const txt = await hfRes.text();
      console.error("HF API returned error:", hfRes.status, txt);
      return res.json({ fulfillmentText: "Sorry, the AI service is not available right now." });
    }

    const data = await hfRes.json();
    console.log("HF raw response:", data);

    let botReply = "Sorry, I couldn't generate a reply.";

    if (Array.isArray(data) && data[0]?.generated_text) {
      botReply = data[0].generated_text;
    } else if (data?.generated_text) {
      botReply = data.generated_text;
    } else if (typeof data === "string") {
      botReply = data;
    }

    return res.json({ fulfillmentText: botReply });

  } catch (err) {
    console.error("Webhook error:", err?.name ?? "", err?.message ?? err);
    return res.json({ fulfillmentText: "Error occurred while generating a response." });
  }
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
