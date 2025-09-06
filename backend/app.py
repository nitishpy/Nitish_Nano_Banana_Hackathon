import os
import base64
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
import google.generativeai as genai
from dotenv import load_dotenv
import io
from PIL import Image

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

# Configure Gemini API
genai.configure(api_key=os.getenv('GEMINI_API_KEY'))

# Initialize the Nano Banana model
model = genai.GenerativeModel('gemini-2.5-flash-image-preview')

@app.route('/api/health', methods=['GET'])
def health_check():
    """Simple health check endpoint"""
    return jsonify({"status": "healthy", "message": "StoryBoard AI Backend is running!"})

@app.route('/api/generate-comic', methods=['POST'])
def generate_comic():
    """Generate comic panels with character consistency"""
    try:
        data = request.json
        story_text = data.get('story', '')
        character_description = data.get('character_description', '')
        style = data.get('style', 'comic book style')
        
        if not story_text or not character_description:
            return jsonify({"error": "Story and character description are required"}), 400
        
        # Split story into panels (simple approach)
        story_beats = split_story_into_beats(story_text)
        
        # Generate panels with character consistency
        panels = []
        reference_prompt = f"{character_description}, {style}, high quality, detailed"
        
        for i, beat in enumerate(story_beats):
            # Create panel-specific prompt with character consistency
            panel_prompt = f"{reference_prompt}. Scene: {beat}. Panel {i+1} of comic strip."
            
            # Generate image using Gemini 2.5 Flash Image
            response = model.generate_content([panel_prompt])
            
            # Extract image data (this is a simplified version)
            if response.candidates and len(response.candidates) > 0:
                candidate = response.candidates[0]
                if candidate.content and candidate.content.parts:
                    for part in candidate.content.parts:
                        if hasattr(part, 'inline_data') and part.inline_data:
                            # Convert image data to base64 for frontend
                            # image_data = part.inline_data.data
                            image_data = base64.b64encode(part.inline_data.data).decode("utf-8")
                            panels.append({
                                "panel_number": i + 1,
                                "scene_description": beat,
                                "image_data": image_data,
                                "image_format": "png"
                            })
                            break
        
        return jsonify({
            "success": True,
            "story": story_text,
            "character_description": character_description,
            "panels": panels,
            "total_panels": len(panels)
        })
        
    except Exception as e:
        print(f"Error generating comic: {str(e)}")
        return jsonify({"error": f"Failed to generate comic: {str(e)}"}), 500

@app.route('/api/edit-panel', methods=['POST'])
def edit_panel():
    """Edit a specific panel with natural language"""
    try:
        data = request.json
        panel_number = data.get('panel_number')
        edit_instruction = data.get('edit_instruction')
        character_description = data.get('character_description', '')
        style = data.get('style', 'comic book style')
        
        if not edit_instruction:
            return jsonify({"error": "Edit instruction is required"}), 400
        
        # Create editing prompt
        edit_prompt = f"{character_description}, {style}. {edit_instruction}. High quality, detailed."
        
        # Generate edited panel
        response = model.generate_content([edit_prompt])
        
        # Extract and return edited image
        if response.candidates and len(response.candidates) > 0:
            candidate = response.candidates[0]
            if candidate.content and candidate.content.parts:
                for part in candidate.content.parts:
                    if hasattr(part, 'inline_data') and part.inline_data:
                        return jsonify({
                            "success": True,
                            "panel_number": panel_number,
                            "edit_instruction": edit_instruction,
                            "image_data": base64.b64encode(part.inline_data.data).decode("utf-8"),
                            "image_format": "png"
                        })
        
        return jsonify({"error": "Failed to generate edited panel"}), 500
        
    except Exception as e:
        print(f"Error editing panel: {str(e)}")
        return jsonify({"error": f"Failed to edit panel: {str(e)}"}), 500

def split_story_into_beats(story):
    """Simple story splitting logic - can be enhanced with NLP"""
    # Split by sentences and group into 4-6 panels
    sentences = story.split('. ')
    if len(sentences) <= 4:
        return sentences
    
    # Group sentences into panels
    panels_per_beat = max(1, len(sentences) // 4)
    beats = []
    
    for i in range(0, len(sentences), panels_per_beat):
        beat = '. '.join(sentences[i:i + panels_per_beat])
        if beat:
            beats.append(beat)
    
    return beats[:6]  # Limit to 6 panels max

if __name__ == '__main__':
    app.run(debug=True, port=5000)
