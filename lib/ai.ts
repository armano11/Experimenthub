const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1/chat/completions";

export async function generateAIChatCompletion(messages: { role: string; content: string }[]) {
  if (!NVIDIA_API_KEY) {
    throw new Error("NVIDIA_API_KEY environment variable is not defined. Please check your .env.local file.");
  }

  try {
    const response = await fetch(NVIDIA_BASE_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${NVIDIA_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "meta/llama-3.1-70b-instruct",
        messages,
        temperature: 0.6,
        max_tokens: 1024
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`NVIDIA API HTTP Error: ${response.status}`, errText);
      throw new Error(`NVIDIA API HTTP Error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error("Error calling NVIDIA NIM API:", error);
    throw error;
  }
}
