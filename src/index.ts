export interface Env {
  AI: any;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // CORS headers for all responses
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    };

    // Handle preflight OPTIONS request
    if (request.method === 'OPTIONS') {
      return new Response(null, { 
        status: 200,
        headers: corsHeaders 
      });
    }

    // Only allow POST requests for actual processing
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { 
        status: 405, 
        headers: corsHeaders 
      });
    }

    try {
      // Get audio file from form data
      const formData = await request.formData();
      const audioFile = formData.get('audio') as File;
      
      if (!audioFile) {
        return new Response(JSON.stringify({ 
          error: 'No audio file provided' 
        }), { 
          status: 400, 
          headers: { 
            ...corsHeaders, 
            'Content-Type': 'application/json' 
          } 
        });
      }

      // Convert audio to array buffer for Whisper
      const audioBuffer = await audioFile.arrayBuffer();
      const audioArray = new Uint8Array(audioBuffer);

      // Call Whisper model via Workers AI
      const response = await env.AI.run('@cf/openai/whisper', {
        audio: [...audioArray],
      });

      // Return successful response with CORS headers
      return new Response(JSON.stringify(response), {
        status: 200,
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        },
      });

    } catch (error) {
      console.error('Whisper processing error:', error);
      
      return new Response(JSON.stringify({ 
        error: 'Speech transcription failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      }), { 
        status: 500, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      });
    }
  },
};
