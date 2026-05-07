const axios = require('axios');
const prisma = require('../config/db');

// List of models for fallback mechanism
const LLM_MODELS = [
  'openrouter/owl-alpha',
  'poolside/laguna-xs.2:free',
  'baidu/cobuddy:free'
];

const generatePrompt = (challengeType) => {
  const isVoice = challengeType === 'voice';
  
  return `You are an expert communication coach and educational content creator. 
Generate a high-quality ${isVoice ? 'voice/speech' : 'writing'} challenge to improve communication skills. 
The output MUST be valid JSON and match the following structure perfectly, with no additional text or formatting outside the JSON block.

Required JSON Structure:
{
  "title": "A catchy, engaging title",
  "description": "Clear explanation of why this challenge helps communication and what the user needs to do.",
  "difficulty": "beginner", // Must be exactly "beginner", "intermediate", or "advanced"
  ${isVoice ? `"voiceConfig": {
    "durationMin": 60, // in seconds
    "durationMax": 180, // in seconds
    "primarySkill": "e.g., Tone modulation, Empathy, Clarity",
    "secondarySkills": ["skill1", "skill2"],
    "scenario": "A detailed scenario setting the stage for the roleplay or speech.",
    "examplePrompt": "A sentence or two they should start with.",
    "tags": ["tag1", "tag2"],
    "scoringWeights": { "clarity": 0.4, "tone": 0.4, "pacing": 0.2 }
  }` : `"writingConfig": {
    "taskType": "e.g., Email, Letter, Story, Dialogue",
    "wordLimitMin": 100,
    "wordLimitMax": 300,
    "tone": "e.g., Professional, Empathetic, Persuasive",
    "primarySkill": "e.g., Conciseness, Structuring, Persuasion",
    "secondarySkills": ["skill1", "skill2"],
    "scenario": "A detailed scenario setting the stage for the writing task.",
    "expectedStructure": ["Greeting", "Body paragraph", "Call to action"],
    "tags": ["tag1", "tag2"],
    "scoringWeights": { "grammar": 0.3, "structure": 0.4, "tone": 0.3 }
  }`}
}`;
};

const callOpenRouter = async (prompt, model) => {
  const response = await axios.post(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      model: model,
      messages: [{ role: 'user', content: prompt }],
      // response_format: { type: 'json_object' } // Removed as not all models support it perfectly, we handle parsing manually
    },
    {
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'HTTP-Referer': 'http://localhost:8081',
        'X-Title': 'Challenge Generation Service'
      }
    }
  );

  return response.data.choices[0].message.content;
};

const generateChallenge = async () => {
  // Randomly select voice or writing
  const type = Math.random() > 0.5 ? 'voice' : 'writing';
  const prompt = generatePrompt(type);

  let lastError = null;

  // Fallback Algorithm Loop
  for (const model of LLM_MODELS) {
    try {
      console.log(`[llmService] Attempting generation with model: ${model}`);
      const rawOutput = await callOpenRouter(prompt, model);
      
      let parsedData;
      try {
        // Extract JSON string if wrapped in markdown
        const jsonMatch = rawOutput.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          throw new Error("No JSON object found in response");
        }
        parsedData = JSON.parse(jsonMatch[0]);
      } catch (parseError) {
        throw new Error(`Failed to parse JSON from ${model}: ${parseError.message}\nRaw Output: ${rawOutput}`);
      }

      // Save to database
      const challenge = await prisma.challenge.create({
        data: {
          title: parsedData.title,
          description: parsedData.description,
          type: type,
          difficulty: parsedData.difficulty,
          isAiGenerated: true,
          createdBy: 'system',
          evaluationMode: 'ai',
          ...(type === 'voice' && parsedData.voiceConfig ? {
            voiceConfig: {
              create: parsedData.voiceConfig
            }
          } : {}),
          ...(type === 'writing' && parsedData.writingConfig ? {
            writingConfig: {
              create: parsedData.writingConfig
            }
          } : {})
        },
        include: {
          voiceConfig: true,
          writingConfig: true
        }
      });

      console.log(`[llmService] Successfully generated and saved challenge with ${model}`);
      console.log(challenge)
      return challenge;

    } catch (error) {
      console.error(`[llmService] Model ${model} failed: ${error.message}`);
      lastError = error;
      // Loop continues to next model
    }
  }

  throw new Error(`All models failed. Last error: ${lastError ? lastError.message : 'Unknown'}`);
};

module.exports = {
  generateChallenge
};
