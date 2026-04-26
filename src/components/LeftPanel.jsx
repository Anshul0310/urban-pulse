import React, { useRef, useState } from 'react';
import { UploadCloud, Video, AlertTriangle } from 'lucide-react';

const LeftPanel = ({ onUpload, incidentData }) => {
  const fileInputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpload(reader.result, file.type);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="panel-header">
        <Video size={20} color="var(--accent-blue)" />
        Multimodal Ingestion
      </div>
      
      <div className="panel-content" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div 
          onClick={() => fileInputRef.current.click()}
          style={{
            border: '2px dashed var(--border-glass)',
            borderRadius: '12px',
            padding: '40px 20px',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            background: 'rgba(0,0,0,0.2)'
          }}
          onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--accent-blue)'}
          onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--border-glass)'}
        >
          <UploadCloud size={40} color="var(--text-secondary)" style={{ margin: '0 auto 10px' }} />
          <p style={{ color: 'var(--text-secondary)' }}>Click to upload CCTV / User footage</p>
          <input 
            type="file" 
            accept="image/*,video/*" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            onChange={handleFileChange}
          />
        </div>

        {previewUrl && (
          <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-glass)' }}>
            <img src={previewUrl} alt="Incident Preview" style={{ width: '100%', display: 'block' }} />
            <div style={{ padding: '8px', background: 'var(--accent-red)', fontSize: '0.8rem', textAlign: 'center', fontWeight: 'bold' }}>
              LIVE FEED ACTIVE
            </div>
          </div>
        )}

        {incidentData && (
          <div style={{ marginTop: 'auto', background: 'rgba(255, 75, 75, 0.1)', padding: '15px', borderRadius: '12px', border: '1px solid rgba(255, 75, 75, 0.3)' }} className="pulse-red">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-red)', marginBottom: '10px' }}>
              <AlertTriangle size={18} /> Severity: {incidentData.severity}
            </h3>
            <p style={{ fontSize: '0.9rem', marginBottom: '5px' }}><strong>Location:</strong> {incidentData.location}</p>
            <p style={{ fontSize: '0.9rem' }}><strong>Action Taken:</strong> {incidentData.action}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeftPanel;
