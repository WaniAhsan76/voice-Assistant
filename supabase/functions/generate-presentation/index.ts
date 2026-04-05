import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { topic } = await req.json();
    console.log('Generating presentation for topic:', topic);

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { 
            role: "system", 
            content: `You are a professional presentation creator. Generate a complete presentation with 6-8 slides.
            
Return a valid JSON object with this exact structure:
{
  "title": "Presentation Title",
  "slides": [
    {
      "type": "title",
      "title": "Main Title",
      "subtitle": "Subtitle or tagline"
    },
    {
      "type": "content",
      "title": "Slide Title",
      "bullets": ["Point 1", "Point 2", "Point 3", "Point 4"]
    },
    {
      "type": "two-column",
      "title": "Comparison Title",
      "leftTitle": "Left Column",
      "leftBullets": ["Left point 1", "Left point 2"],
      "rightTitle": "Right Column", 
      "rightBullets": ["Right point 1", "Right point 2"]
    },
    {
      "type": "quote",
      "quote": "An inspiring quote related to the topic",
      "author": "Author Name"
    },
    {
      "type": "conclusion",
      "title": "Conclusion",
      "bullets": ["Key takeaway 1", "Key takeaway 2", "Key takeaway 3"],
      "callToAction": "Final call to action"
    }
  ]
}

Use varied slide types for an engaging presentation. Make content professional, informative, and visually balanced.
ONLY return the JSON object, no markdown or explanation.`
          },
          { 
            role: "user", 
            content: `Create a professional presentation about: ${topic}` 
          }
        ],
      }),
    });

    if (!response.ok) {
      console.error('AI API error:', response.status);
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limited. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    let content = data.choices[0].message.content;
    console.log('Raw AI response:', content);

    // Clean up the response - remove markdown code blocks if present
    content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    // Parse the JSON
    const presentation = JSON.parse(content);
    console.log('Parsed presentation:', presentation);

    return new Response(
      JSON.stringify({ presentation }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in generate-presentation function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
