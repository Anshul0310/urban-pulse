import React, { useState } from 'react';
import './App.css';
import LeftPanel from './components/LeftPanel';
import CenterMap from './components/CenterMap';
import RightPanel from './components/RightPanel';
import { processIncidentMedia } from './services/geminiAgent';

function App() {
  const [logs, setLogs] = useState([]);
  const [incidentData, setIncidentData] = useState(null);

  const addLog = (log) => {
    setLogs(prev => [...prev, { ...log, time: new Date().toLocaleTimeString() }]);
  };

  const handleMediaUpload = async (mediaBase64, mimeType) => {
    setIncidentData(null); // Reset
    addLog({ type: 'info', message: 'New incident media received.' });
    
    const result = await processIncidentMedia(mediaBase64, mimeType, addLog);
    if (result) {
      setIncidentData(result);
    }
  };

  return (
    <div className="app-container">
      <LeftPanel onUpload={handleMediaUpload} incidentData={incidentData} />
      <CenterMap incidentData={incidentData} />
      <RightPanel logs={logs} />
    </div>
  );
}

export default App;
