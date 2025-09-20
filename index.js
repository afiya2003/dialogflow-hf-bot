import express from "express";
import bodyParser from "body-parser";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();
const app = express();
app.use(bodyParser.json());

app.post("/webhook", async (req, res) => {
  try {
    const query = req.body.queryResult.queryText; // User's input
    console.log("User said:", query);

    // Call Hugging Face API
    const response = await fetch(
      `https://api-inference.huggingface.co/models/${process.env.HF_MODEL}`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.HF_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inputs: query }),
      }
    );

    const data = await response.json();
    let botReply = "Sorry, I couldn’t generate a reply.";

    if (Array.isArray(data) && data[0]?.generated_text) {
      botReply = data[0].generated_text;
    } else if (data?.generated_text) {
      botReply = data.generated_text;
    }

    res.json({ fulfillmentText: botReply });

  } catch (error) {
    console.error(error);
    res.json({ fulfillmentText: "Error occurred while generating a response." });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
