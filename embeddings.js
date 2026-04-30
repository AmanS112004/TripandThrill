require("dotenv").config();
const OpenAI = require("openai");
const fs = require("fs");

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

async function extractEmbeddings(text) {
    if (!text) {
        console.error("❌ Please provide text to generate embeddings for.");
        console.log("Usage: node embeddings.js \"<text to analyze>\"");
        process.exit(1);
    }

    try {
        console.log(`🧠 Generating embeddings for text (${text.length} chars)...`);
        
        const response = await openai.embeddings.create({
            model: "text-embedding-3-small",
            input: text,
            dimensions: 384, // Explicitly requesting 384 dimensions
        });

        const vec = response.data[0].embedding;

        console.log(`✅ Embedding dimension: ${vec.length}`);
        console.log(`📊 First 5 values: ${vec.slice(0, 5)}`);

        // Save to file for easy usage
        fs.writeFileSync("embeddings_384_node.json", JSON.stringify(vec));
        console.log(`💾 Full embeddings saved to embeddings_384_node.json`);

        return vec;
    } catch (error) {
        console.error("❌ Error generating embeddings:", error.message);
        process.exit(1);
    }
}

// Run if called directly
if (require.main === module) {
    const inputText = process.argv[2];
    extractEmbeddings(inputText);
}

module.exports = { extractEmbeddings };
