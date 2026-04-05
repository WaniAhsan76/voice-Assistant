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
    const { message, userEmail, pwdMode } = await req.json();
    console.log('Received message:', message);
    console.log('User email:', userEmail);
    console.log('PWD Mode:', pwdMode);

    const lowerMessage = message.toLowerCase().trim();

    // PWD Mode: Handle "help" or "what can you do" commands
    if (lowerMessage === 'help' || lowerMessage.includes('what can you do') || lowerMessage.includes('what can i do')) {
      const helpResponse = pwdMode 
        ? "I am your AI Voice Assistant. I can help you with many things. Here is what I can do: Open apps like YouTube, Facebook, Instagram, and WhatsApp. Take photos and record videos using camera. Check and send emails. Play music on YouTube. Create images using AI. Create PowerPoint presentations. Search Google and find places on maps. Just speak clearly and tell me what you need."
        : "I can help you with: Opening apps (YouTube, Facebook, WhatsApp), Camera controls (take photo, record video), Email and WhatsApp messaging, Playing music on YouTube, Creating AI images and presentations, Google search and maps. Just ask!";
      
      return new Response(
        JSON.stringify({ 
          type: 'answer',
          response: helpResponse
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Camera commands
    if (lowerMessage.includes('open camera')) {
      return new Response(
        JSON.stringify({ 
          type: 'camera',
          action: 'open',
          response: 'Opening camera for you.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (lowerMessage.includes('close camera')) {
      return new Response(
        JSON.stringify({ 
          type: 'camera',
          action: 'close',
          response: 'Closing camera.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (lowerMessage.includes('take photo') || lowerMessage.includes('take picture')) {
      return new Response(
        JSON.stringify({ 
          type: 'camera',
          action: 'photo',
          response: 'Taking photo now.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (lowerMessage.includes('start recording') || lowerMessage.includes('record video')) {
      return new Response(
        JSON.stringify({ 
          type: 'camera',
          action: 'record',
          response: 'Starting video recording.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // WhatsApp commands
    if (lowerMessage.includes('send whatsapp') || lowerMessage.includes('whatsapp message')) {
      const nameMatch = lowerMessage.match(/(?:send whatsapp (?:to|message to) |whatsapp )([^saying]+?)(?:\s+saying\s+|\s+that\s+)/i);
      const messageMatch = lowerMessage.match(/saying\s+(.+)/i);
      
      if (nameMatch && messageMatch) {
        const contactName = nameMatch[1].trim();
        const messageText = messageMatch[1].trim();
        const whatsappUrl = `https://web.whatsapp.com/send?text=${encodeURIComponent(messageText)}`;
        
        return new Response(
          JSON.stringify({ 
            type: 'command',
            action: 'open',
            url: whatsappUrl,
            contactName,
            messageText,
            response: `Opening WhatsApp to send message to ${contactName}.`
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (lowerMessage.includes('read') && lowerMessage.includes('whatsapp')) {
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: 'https://web.whatsapp.com',
          response: 'Opening WhatsApp Web to check your messages.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (lowerMessage.includes('open whatsapp')) {
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: 'https://web.whatsapp.com',
          response: 'Opening WhatsApp Web.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Email commands - read unread emails
    if (lowerMessage.includes('read') && (lowerMessage.includes('unread email') || lowerMessage.includes('new email'))) {
      const gmailUrl = userEmail 
        ? `https://mail.google.com/mail/u/${userEmail}/#search/is:unread`
        : 'https://mail.google.com/mail/u/0/#search/is:unread';
      
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: gmailUrl,
          response: 'Showing your unread emails'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (lowerMessage.includes('send email') || lowerMessage.includes('send an email')) {
      const recipientMatch = lowerMessage.match(/(?:to|email)\s+([^\s]+)/i);
      const messageMatch = lowerMessage.match(/saying\s+(.+)/i);
      
      if (recipientMatch && messageMatch) {
        const recipient = recipientMatch[1].trim();
        const emailText = messageMatch[1].trim();
        const gmailUrl = `https://mail.google.com/mail/?view=cm&to=${encodeURIComponent(recipient)}&su=&body=${encodeURIComponent(emailText)}`;
        
        return new Response(
          JSON.stringify({ 
            type: 'command',
            action: 'open',
            url: gmailUrl,
            response: `Opening Gmail to send email to ${recipient}.`
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: 'https://mail.google.com/mail/?view=cm',
          response: 'Opening Gmail to compose a new email.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (lowerMessage.includes('search') && (lowerMessage.includes('gmail') || lowerMessage.includes('email'))) {
      const searchMatch = lowerMessage.match(/(?:search|find).+?(?:for|in)\s+(.+)/i);
      if (searchMatch) {
        const searchTerm = searchMatch[1].trim().replace(/gmail|email/gi, '').trim();
        const gmailUrl = userEmail 
          ? `https://mail.google.com/mail/u/${userEmail}/#search/${encodeURIComponent(searchTerm)}`
          : `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(searchTerm)}`;
        
        return new Response(
          JSON.stringify({ 
            type: 'command',
            action: 'open',
            url: gmailUrl,
            response: `Searching Gmail for ${searchTerm}`
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (lowerMessage.includes('check my email') || lowerMessage.includes('check email') || 
        lowerMessage.includes('check my gmail') || lowerMessage.includes('check gmail') || 
        lowerMessage.includes('open gmail')) {
      const gmailUrl = userEmail 
        ? `https://mail.google.com/mail/u/${userEmail}/#inbox`
        : 'https://mail.google.com/mail/u/0/#inbox';
      
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: gmailUrl,
          response: 'Opening your Gmail inbox'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Social media commands
    if (lowerMessage.includes('open facebook') || lowerMessage.includes('facebook')) {
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: 'https://facebook.com',
          response: 'Opening Facebook for you.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    if (lowerMessage.includes('open instagram') || lowerMessage.includes('instagram')) {
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: 'https://instagram.com',
          response: 'Opening Instagram for you.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (lowerMessage.includes('open youtube')) {
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: 'https://youtube.com',
          response: 'Opening YouTube for you.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // YouTube commands
    if (lowerMessage.includes('play') && (lowerMessage.includes('lofi') || lowerMessage.includes('lo-fi'))) {
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: 'https://www.youtube.com/results?search_query=lofi+beats',
          response: 'Playing lofi beats on YouTube.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (lowerMessage.includes('play') && lowerMessage.includes('sad')) {
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: 'https://www.youtube.com/results?search_query=sad+songs+playlist',
          response: 'Playing sad songs on YouTube.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (lowerMessage.includes('play') && (lowerMessage.includes('happy') || lowerMessage.includes('upbeat'))) {
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: 'https://www.youtube.com/results?search_query=happy+songs+playlist',
          response: 'Playing happy songs on YouTube.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (lowerMessage.includes('play') && lowerMessage.includes('romantic')) {
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: 'https://www.youtube.com/results?search_query=romantic+songs+playlist',
          response: 'Playing romantic songs on YouTube.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (lowerMessage.includes('play') && (lowerMessage.includes('song') || lowerMessage.includes('music') || lowerMessage.includes('video'))) {
      const songQuery = lowerMessage
        .replace(/play/gi, '')
        .replace(/song/gi, '')
        .replace(/music/gi, '')
        .replace(/video/gi, '')
        .replace(/on youtube/gi, '')
        .replace(/a/gi, '')
        .trim();
      
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: `https://www.youtube.com/results?search_query=${encodeURIComponent(songQuery)}`,
          response: `Playing ${songQuery} on YouTube.`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    // Weather commands
    if (lowerMessage.includes('weather')) {
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: 'https://www.google.com/search?q=weather',
          response: 'Checking the weather for you.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Location and maps commands
    if (lowerMessage.includes('find') && (lowerMessage.includes('nearest') || lowerMessage.includes('nearby'))) {
      const placeMatch = lowerMessage.match(/(?:find|search).+?(?:nearest|nearby)\s+(.+)/i);
      if (placeMatch) {
        const place = placeMatch[1].trim();
        return new Response(
          JSON.stringify({ 
            type: 'command',
            action: 'open',
            url: `https://www.google.com/maps/search/${encodeURIComponent(place)}`,
            response: `Finding nearest ${place} for you.`
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (lowerMessage.includes('restaurant') || lowerMessage.includes('food near me')) {
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: 'https://www.google.com/maps/search/restaurants',
          response: 'Finding restaurants near you.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (lowerMessage.includes('directions to') || lowerMessage.includes('how to get to')) {
      const destMatch = lowerMessage.match(/(?:directions to|how to get to)\s+(.+)/i);
      if (destMatch) {
        const destination = destMatch[1].trim();
        return new Response(
          JSON.stringify({ 
            type: 'command',
            action: 'open',
            url: `https://www.google.com/maps/dir//${encodeURIComponent(destination)}`,
            response: `Getting directions to ${destination}.`
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // System commands (limited in web environment)
    if (lowerMessage.includes('volume') || lowerMessage.includes('brightness') || 
        lowerMessage.includes('shutdown') || lowerMessage.includes('restart') ||
        lowerMessage.includes('battery') || lowerMessage.includes('cpu') || lowerMessage.includes('ram')) {
      return new Response(
        JSON.stringify({ 
          type: 'answer',
          response: "I'm a web-based assistant, so I can't control system settings like volume, brightness, or see battery levels. But I can help you open apps, search the web, play music, and more!"
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Reminder/alarm/notes commands
    if (lowerMessage.includes('remind') || lowerMessage.includes('alarm') || lowerMessage.includes('note')) {
      return new Response(
        JSON.stringify({ 
          type: 'answer',
          response: "I can help with that! Reminders and notes features are coming soon. For now, I can open Google Keep or your calendar app."
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Screenshot/screen recording
    if (lowerMessage.includes('screenshot') || lowerMessage.includes('screen record')) {
      return new Response(
        JSON.stringify({ 
          type: 'answer',
          response: "System screenshots aren't available in web apps. I can only take photos using the camera. Try saying 'open camera' or 'take photo'."
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Image generation command
    if (lowerMessage.includes('create') && (lowerMessage.includes('image') || lowerMessage.includes('picture') || lowerMessage.includes('photo')) && lowerMessage.includes('of')) {
      const descriptionMatch = lowerMessage.match(/(?:create\s+(?:an?\s+)?(?:image|picture|photo)\s+of\s+)(.+)/i);
      const description = descriptionMatch ? descriptionMatch[1].trim() : '';
      
      if (description) {
        return new Response(
          JSON.stringify({ 
            type: 'generate-image',
            description: description,
            response: `Creating an image of "${description}". Please wait while I generate it...`
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // PPT/Presentation creation command - Internal generation
    if (lowerMessage.includes('create') && (lowerMessage.includes('ppt') || lowerMessage.includes('presentation') || lowerMessage.includes('powerpoint'))) {
      const topicMatch = lowerMessage.match(/(?:create\s+(?:a\s+)?(?:ppt|presentation|powerpoint)\s+(?:on|about|for)\s+)(.+)/i);
      const topic = topicMatch ? topicMatch[1].trim() : 'general topic';
      
      return new Response(
        JSON.stringify({ 
          type: 'generate-ppt',
          topic: topic,
          response: `Creating a presentation on "${topic}". Please wait while I generate the slides...`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Google search command
    if (lowerMessage.includes('search') && (lowerMessage.includes('google') || lowerMessage.includes('for'))) {
      const searchQuery = lowerMessage
        .replace(/search/gi, '')
        .replace(/google/gi, '')
        .replace(/for/gi, '')
        .trim();
      
      return new Response(
        JSON.stringify({ 
          type: 'command',
          action: 'open',
          url: `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`,
          response: `Searching Google for ${searchQuery}.`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Try to use AI for non-command messages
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
            content: "You are a helpful voice assistant. Keep your responses concise and conversational, like you're speaking to someone. Limit responses to 2-3 sentences." 
          },
          { role: "user", content: message }
        ],
      }),
    });

    if (!response.ok) {
      console.error('AI API error:', response.status, await response.text());
      
      // Return a helpful message during rate limiting instead of throwing error
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ 
            type: 'answer',
            response: "I'm experiencing high traffic right now. Try asking me to open YouTube, Gmail, or search Google instead, or wait a moment and try your question again.",
            isRateLimited: true
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required. Please add credits to your workspace." }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;
    console.log('AI response:', aiResponse);

    return new Response(
      JSON.stringify({ 
        type: 'answer',
        response: aiResponse 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in voice-ai function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
