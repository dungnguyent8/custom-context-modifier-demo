import OpenAI from "openai";
import readline from "readline";
import dotenv from "dotenv";

dotenv.config();

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL
});

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function chatWithAI(message, conversationHistory) {
    try {
        const completion = await openai.chat.completions.create({
            model: "glm-4.6",
            messages: [
                {"role": "system", "content": "You are a helpful assistant."},
                ...conversationHistory,
                {"role": "user", "content": message}
            ],
            stream: true,
        });

        let response = "";
        process.stdout.write("Assistant: ");

        for await (const chunk of completion) {
            const content = chunk.choices[0].delta.content || chunk.choices[0].delta.reasoning_content;
            if (content) {
                process.stdout.write(content);
                response += content;
            }
        }

        console.log();
        return response;
    } catch (error) {
        console.error("Error:", error.message);
        return null;
    }
}

async function startChat() {
    console.log("🤖 ChatBot AI - Type 'exit' to quit");
    console.log("--------------------------------");

    const conversationHistory = [];

    while (true) {
        const question = await new Promise((resolve) => {
            rl.question("You: ", (input) => resolve(input.trim()));
        });

        if (question.toLowerCase() === 'exit') {
            console.log("Goodbye! 👋");
            break;
        }

        if (question === '') {
            continue;
        }

        conversationHistory.push({"role": "user", "content": question});

        const response = await chatWithAI(question, conversationHistory);

        if (response) {
            conversationHistory.push({"role": "assistant", "content": response});
        }
    }

    rl.close();
}

startChat().catch(console.error);