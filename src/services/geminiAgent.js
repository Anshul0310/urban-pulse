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
export const processIncidentMedia = async (mediaBase64, mimeType, cameraLocation, onLogUpdate) => {
  onLogUpdate({ type: "info", message: "Starting Gemini multimodal analysis..." });

  if (!ai) {
    onLogUpdate({ type: "warning", message: "No API Key found. Running simulated agent logic." });
    
    // Simulate delay
    await new Promise(r => setTimeout(r, 2000));
    onLogUpdate({ type: "ai", message: `Analyzed media from camera at ${cameraLocation}: High severity waterlogging detected at Silk Board. 2 feet water level. Stranded vehicles visible.` });
    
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
    const bmtcTool = {
      functionDeclarations: [
        {
          name: "check_bmtc_schedule",
          description: "Check the BMTC bus schedule and congestion at a given location in Bengaluru.",
          parameters: {
            type: "OBJECT",
            properties: {
              location: { type: "STRING", description: "The location to check" }
            },
            required: ["location"]
          }
        },
        {
          name: "reroute_emergency_services",
          description: "Calculate a new route for emergency services avoiding a specified incident location.",
          parameters: {
            type: "OBJECT",
            properties: {
              incident_location: { type: "STRING", description: "The location of the incident to avoid." },
              severity: { type: "STRING", description: "The severity of the incident (Low, Medium, High)." }
            },
            required: ["incident_location", "severity"]
          }
        }
      ]
    };

    const prompt = `Analyze this incident footage from Bengaluru. 
The camera is located at coordinates/location: ${cameraLocation}.
1. Categorize severity (Low, Medium, High).
2. Identify the likely location (use the provided camera location if applicable).
3. Describe the scene briefly.
4. You MUST call check_bmtc_schedule and reroute_emergency_services based on the location and severity you identified to get transit data and a rerouting action.
After using the tools, output a final JSON object with the results formatted exactly as:
{"severity": "High", "location": "Silk Board", "description": "...", "action": "...", "bmtcData": {...}}`;
    
    onLogUpdate({ type: "info", message: "Sending to Gemini API with Tool configurations..." });
    
    let contents = [
      {
        role: "user",
        parts: [
          { text: prompt },
          {
            inlineData: {
               data: mediaBase64.split(',')[1],
               mimeType: mimeType
            }
          }
        ]
      }
    ];

    let bmtcData = null;
    let action = null;
    let severity = "Unknown";
    let location = "Unknown";
    let finalDescription = "";

    // Allow up to 3 turns for tool calling
    for (let turn = 0; turn < 3; turn++) {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: contents,
        config: {
          tools: [bmtcTool]
        }
      });

      if (response.functionCalls && response.functionCalls.length > 0) {
        let functionResponses = [];
        
        // Push the model's tool calls to the history
        contents.push({
          role: "model",
          parts: response.functionCalls.map(fc => ({ functionCall: fc }))
        });

        for (const call of response.functionCalls) {
          if (call.name === "check_bmtc_schedule") {
            const loc = call.args.location || "Silk Board";
            onLogUpdate({ type: "tool", message: `Agent called check_bmtc_schedule('${loc}')` });
            const res = check_bmtc_schedule(loc);
            bmtcData = res;
            location = loc;
            onLogUpdate({ type: "tool_result", message: `BMTC congestion: ${res.congestion}` });
            
            functionResponses.push({
              functionResponse: {
                name: call.name,
                response: res
              }
            });
          } else if (call.name === "reroute_emergency_services") {
            const loc = call.args.incident_location || location;
            const sev = call.args.severity || "Medium";
            onLogUpdate({ type: "tool", message: `Agent called reroute_emergency_services('${loc}', '${sev}')` });
            const res = reroute_emergency_services(loc, sev);
            action = res.newRoute;
            severity = sev;
            onLogUpdate({ type: "tool_result", message: `Rerouted: ${res.newRoute}` });
            
            functionResponses.push({
              functionResponse: {
                name: call.name,
                response: res
              }
            });
          }
        }

        // Push the tool results to history
        contents.push({
          role: "user",
          parts: functionResponses
        });

      } else {
        // Model provided final text response
        const text = response.text();
        finalDescription = text;
        onLogUpdate({ type: "ai", message: `Gemini Final Analysis: completed.` });
        
        // Try to parse the JSON output
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          try {
            const parsed = JSON.parse(match[0]);
            return {
              severity: parsed.severity || severity,
              location: parsed.location || location,
              action: parsed.action || action,
              bmtcData: parsed.bmtcData || bmtcData || {}
            };
          } catch (e) {}
        }
        break; // Exit loop if no function calls
      }
    }

    // Fallback if parsing fails or loops end
    return {
      severity: severity,
      location: location,
      action: action || "Proceed with caution",
      bmtcData: bmtcData || {}
    };

  } catch (error) {
    onLogUpdate({ type: "error", message: `Error: ${error.message}` });
    return null;
  }
};
