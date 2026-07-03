import { createCompletion } from "@anvia/core";
import { getClient } from "../../utils/openai-config.js";

// const GENERATE_SCORE_SYSTEM_PROMPT = `
// YOU ARE EXPERT in choosing career path, give advice to the user in navigating career with AI

// <output_format>

// -Description
// -AI Impact
// -Actions

// </output_format>`

export async function generateScore(context:string, instructions: string) {
    const OPENAI_API_KEY = process.env.OPENAI_API_KEY as string

    const client = getClient({apiKey: OPENAI_API_KEY})
    const model = client.completionModel("glm-5.1")
    const response = await createCompletion(model, {
        instructions: instructions,
        input: context
    })

    return response.text
}