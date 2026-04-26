import { GoogleGenAI } from '@google/genai';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';

// Initialize only if key exists
const ai = apiKey ? new GoogleGenAI({ apiKey: apiKey }) : null;

// Mock BMTC and Routing Tools for the Agent
const bmtcSchedule = {
  "Silk Board": { congestion: "High", waitTime: "45 mins", activeBuses: 2 },
  "Koramangala": { congestion: "Medium", waitTime: "15 mins", activeBuses: 5 },
  "Indiranagar": { congestion: "Low", waitTime: "5 mins", activeBuses: 8 },
};

export const check_bmtc_schedule = (location) => {
  console.log(`Agent executing tool: check_bmtc_schedule for ${location}`);
  return bmtcSchedule[location] || { congestion: "Unknown", waitTime: "N/A", activeBuses: 0 };
};

export const reroute_emergency_services = (incident_location, severity) => {
  console.log(`Agent executing tool: reroute_emergency_services at ${incident_location} (Severity: ${severity})`);
  let newRoute = "Standard Route";
  if (severity.toLowerCase().includes("high") || severity.toLowerCase().includes("flood")) {
    newRoute = `Rerouting via Outer Ring Road to avoid ${incident_location}`;
  } else {
    newRoute = `Proceed with caution through ${incident_location}`;
  }
  return { status: "Rerouted", newRoute, estimatedDelay: "12 mins" };
};

// Main processing function
export const processIncidentMedia = async (mediaBase64, mimeType, onLogUpdate) => {
  onLogUpdate({ type: "info", message: "Starting Gemini multimodal analysis..." });

  if (!ai) {
    onLogUpdate({ type: "warning", message: "No API Key found. Running simulated agent logic." });
    
    // Simulate delay
    await new Promise(r => setTimeout(r, 2000));
    onLogUpdate({ type: "ai", message: "Analyzed media: High severity waterlogging detected at Silk Board. 2 feet water level. Stranded vehicles visible." });
    
    await new Promise(r => setTimeout(r, 1500));
    onLogUpdate({ type: "tool", message: "Calling check_bmtc_schedule('Silk Board')" });
    const bmtc = check_bmtc_schedule("Silk Board");
    onLogUpdate({ type: "tool_result", message: `BMTC congestion is ${bmtc.congestion}. Active buses: ${bmtc.activeBuses}.` });
    
    await new Promise(r => setTimeout(r, 1500));
    onLogUpdate({ type: "tool", message: "Calling reroute_emergency_services('Silk Board', 'High')" });
    const route = reroute_emergency_services("Silk Board", "High");
    onLogUpdate({ type: "tool_result", message: `New Route: ${route.newRoute}` });
    
    return {
      severity: "High",
      location: "Silk Board",
      action: route.newRoute,
      bmtcData: bmtc
    };
  }

  // Real API Logic
  try {
    const prompt = `Analyze this incident footage from Bengaluru. 
1. Categorize severity (Low, Medium, High).
2. Identify the likely location (if discernible, else guess 'Silk Board' for demo).
3. Describe the scene briefly.
Return JSON in this format: {"severity": "High", "location": "Silk Board", "description": "..."}`;
    
    onLogUpdate({ type: "info", message: "Sending to Gemini API..." });
    
    // Using simple generate content. In a real app we would use Function Calling config.
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        { text: prompt },
        {
          inlineData: {
             data: mediaBase64.split(',')[1], // Remove data URL prefix
             mimeType: mimeType
          }
        }
      ]
    });

    const text = response.text();
    // Parse JSON
    const match = text.match(/\{[\s\S]*\}/);
    let parsed = { severity: "High", location: "Silk Board", description: text };
    if (match) {
      try {
        parsed = JSON.parse(match[0]);
      } catch (e) {}
    }

    onLogUpdate({ type: "ai", message: `Gemini Analysis: ${parsed.description}` });
    
    // Manual tool call execution loop for the demo
    onLogUpdate({ type: "tool", message: `Calling check_bmtc_schedule('${parsed.location}')` });
    const bmtc = check_bmtc_schedule(parsed.location);
    onLogUpdate({ type: "tool_result", message: `BMTC congestion: ${bmtc.congestion}` });
    
    onLogUpdate({ type: "tool", message: `Calling reroute_emergency_services('${parsed.location}', '${parsed.severity}')` });
    const route = reroute_emergency_services(parsed.location, parsed.severity);
    onLogUpdate({ type: "tool_result", message: `Rerouted: ${route.newRoute}` });

    return {
      severity: parsed.severity,
      location: parsed.location,
      action: route.newRoute,
      bmtcData: bmtc
    };

  } catch (error) {
    onLogUpdate({ type: "error", message: `Error: ${error.message}` });
    return null;
  }
};
