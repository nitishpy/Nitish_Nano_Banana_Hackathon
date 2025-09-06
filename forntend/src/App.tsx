import React, { useState } from 'react';
import axios from 'axios';
import './App.css';
import { FaRocket, FaEdit, FaDownload } from 'react-icons/fa';

// ✅ Define interface for edit-panel API response
interface EditPanelResponse {
  success: boolean;
  image_data: string; // base64 string
  message?: string; // optional message from backend
}

interface Panel {
  panel_number: number;
  scene_description: string;
  image_data: string;
  image_format: string;
}

interface ComicResponse {
  success: boolean;
  story: string;
  character_description: string;
  panels: Panel[];
  total_panels: number;
  message?: string; // Add optional message field
}

function App() {
  const [story, setStory] = useState('');
  const [characterDescription, setCharacterDescription] = useState('');
  const [style, setStyle] = useState('comic book style');
  const [panels, setPanels] = useState<Panel[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingPanel, setEditingPanel] = useState<number | null>(null);
  const [editInstruction, setEditInstruction] = useState('');

  const API_BASE = 'http://localhost:5000/api';

  const generateComic = async () => {
    if (!story.trim() || !characterDescription.trim()) {
      alert('Please provide both story and character description');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post<ComicResponse>(`${API_BASE}/generate-comic`, {
        story: story.trim(),
        character_description: characterDescription.trim(),
        style: style
      });

      if (response.data.success) {
        setPanels(response.data.panels);
      } else {
        alert('Failed to generate comic: ' + (response.data.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error generating comic:', error);
      alert('Error generating comic. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const editPanel = async (panelNumber: number) => {
    if (!editInstruction.trim()) {
      alert('Please provide edit instruction');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post<EditPanelResponse>(`${API_BASE}/edit-panel`, {
        panel_number: panelNumber,
        edit_instruction: editInstruction.trim(),
        character_description: characterDescription,
        style: style
      });

      if (response.data.success) {
        setPanels(prev => prev.map(panel =>
          panel.panel_number === panelNumber
            ? { ...panel, image_data: response.data.image_data }
            : panel
        ));
        setEditingPanel(null);
        setEditInstruction('');
      } else {
        alert('Failed to edit panel: ' + (response.data.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error editing panel:', error);
      alert('Error editing panel. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const downloadComic = () => {
    panels.forEach((panel, index) => {
      const link = document.createElement('a');
      link.href = `data:image/png;base64,${panel.image_data}`;
      link.download = `comic-panel-${index + 1}.png`;
      // ✅ Append to body to ensure click works in all browsers
      document.body.appendChild(link);
      link.click();
      // ✅ Cleanup
      document.body.removeChild(link);
    });
  };

  return (
    <div className="App">
      <header className="app-header">
        <h1>🎨 StoryBoard AI</h1>
        <p>Create consistent character comics with AI</p>
      </header>

      <main className="main-content">
        {/* Input Section */}
        <section className="input-section">
          <div className="input-group">
            <label htmlFor="character">Character Description:</label>
            <input
              id="character"
              type="text"
              value={characterDescription}
              onChange={(e) => setCharacterDescription(e.target.value)}
              placeholder="e.g., A brave young knight with blonde hair and blue eyes"
              className="character-input"
            />
          </div>

          <div className="input-group">
            <label htmlFor="story">Your Story:</label>
            <textarea
              id="story"
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Tell your story... e.g., Sarah walks into a coffee shop, orders a latte, spills it on her shirt, laughs about it"
              className="story-input"
              rows={4}
            />
          </div>

          <div className="input-group">
            <label htmlFor="style">Art Style:</label>
            <select 
              id="style"
              value={style} 
              onChange={(e) => setStyle(e.target.value)}
              className="style-select"
            >
              <option value="comic book style">Comic Book</option>
              <option value="manga style">Manga</option>
              <option value="children's book illustration">Children's Book</option>
              <option value="watercolor painting style">Watercolor</option>
              <option value="digital art style">Digital Art</option>
            </select>
          </div>

          <button 
            onClick={generateComic}
            disabled={loading}
            className="generate-btn"
          >
            {/* <FaRocket /> {loading ? 'Creating Magic...' : 'Generate Comic'} */}
            {loading ? 'Creating Magic...' : 'Generate Comic'}
          </button>
        </section>

        {/* Comic Panels Display */}
        {panels.length > 0 && (
          <section className="comic-section">
            <div className="comic-header">
              <h2>Your Story Comic</h2>
              {/* <button onClick={downloadComic} className="download-btn">
                <FaDownload /> Download All
              </button> */}
              <button onClick={downloadComic} className="download-btn">
                Download All
                </button>
            </div>
            
            <div className="comic-strip">
              {panels.map((panel) => (
                <div key={panel.panel_number} className="panel-container">
                  <div className="panel">
                    <img 
                      src={`data:image/png;base64,${panel.image_data}`}
                      alt={`Panel ${panel.panel_number}`}
                      className="panel-image"
                    />
                    <div className="panel-caption">
                      Panel {panel.panel_number}: {panel.scene_description}
                    </div>
                    
                    {editingPanel === panel.panel_number ? (
                      <div className="edit-controls">
                        <input
                          type="text"
                          value={editInstruction}
                          onChange={(e) => setEditInstruction(e.target.value)}
                          placeholder="e.g., make the character look more surprised"
                          className="edit-input"
                        />
                        <button 
                          onClick={() => editPanel(panel.panel_number)}
                          disabled={loading}
                          className="apply-edit-btn"
                        >
                          Apply
                        </button>
                        <button 
                          onClick={() => setEditingPanel(null)}
                          className="cancel-edit-btn"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setEditingPanel(panel.panel_number)}
                        className="edit-btn"
                        >
                        Edit Panel
                        </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;